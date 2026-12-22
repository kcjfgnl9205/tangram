import { onScopeDispose, ref } from 'vue'
import {
  emptyValueOf,
  finishSlidingSession,
  getSlidingImageUrl,
  isSolved,
  moveTile,
  shuffleBoard,
  solveBoard,
  startSlidingSession,
  submitSlidingScore,
  type SlidingFinishResult,
  type SlidingMode,
} from '@/entities/sliding'
import { preloadSfx, sfx } from '@/shared/lib'

interface Options {
  levelId: number
  /** 한 변의 칸 수 */
  size: number
  /** 퍼즐판에 깔 정사각 원본 경로 */
  imageUrl: string
  /** 지금 푸는 그림. 랭킹은 그림·단계 짝으로 매겨진다 */
  imageId: number
  /** daily 만 랭킹에 올라간다 */
  mode: SlidingMode
}

export type SlidingDirection = 'up' | 'down' | 'left' | 'right'

/**
 * 1배속에서 한 수에 쓰는 시간(ms).
 *
 * 전체 재생 시간을 맞추려고 수가 많을수록 빠르게 하면, 같은 배속인데 6×6 이 4×4 보다
 * 세 배 빨라져 배속이라는 말이 뜻을 잃는다. **판 크기와 무관하게 한 수의 시간을 고정**한다.
 * 조각이 미끄러지는 데 걸리는 시간(SlidingTile 의 duration-150)에 맞춘다 — 더 짧으면
 * 앞 수가 다 미끄러지기 전에 다음 수가 시작돼 무엇이 어디로 갔는지 따라갈 수 없다.
 */
const REPLAY_STEP_MS = 150

/**
 * 방향키 → 빈 칸을 기준으로 **어느 쪽 조각이 들어오는지**.
 * ↑ 는 빈 칸 아래 조각이 위로 올라온다 — 조각이 움직이는 방향으로 읽는다.
 */
const OFFSET: Record<SlidingDirection, [row: number, col: number]> = {
  up: [1, 0],
  down: [-1, 0],
  left: [0, 1],
  right: [0, -1],
}

/** 그림이 늦게 뜨면 빈 판을 밀게 된다 — 다 받은 뒤에 시작한다(최대 5초 대기) */
const preloadImage = (url: string) =>
  Promise.race([
    new Promise<void>((resolve) => {
      const img = new Image()
      img.onload = img.onerror = () => resolve()
      img.src = getSlidingImageUrl(url)
    }),
    new Promise<void>((resolve) => setTimeout(resolve, 5000)),
  ])

export function useSlidingGame({ levelId, size, imageUrl, imageId, mode }: Options) {
  const board = ref<number[]>(shuffleBoard(size))
  const moves = ref(0)
  const elapsedMs = ref(0)
  // ready: 첫 조각을 밀면 시작 → playing → finished
  const status = ref<'ready' | 'playing' | 'finished'>('ready')
  const imageReady = ref(false)
  /** 정답 재생 중 */
  const replaying = ref(false)
  /** 재생 배속 — 재생 중에 바꿔도 다음 수부터 바로 반영된다 */
  const speed = ref(1)
  /** 정답을 봤다 — 이 판은 랭킹에 올리지 않는다 */
  const voided = ref(false)
  // finish 응답 전에는 null — 서버가 시간을 확정할 때까지 결과를 확정하지 않는다
  const result = ref<SlidingFinishResult | null>(null)
  const submittedRank = ref<number | null>(null)

  let startedAt = 0
  let tickTimer: ReturnType<typeof setInterval> | undefined
  let replayTimer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  let sessionId: Promise<string | null> | null = null

  void preloadImage(imageUrl).then(() => {
    if (!disposed) imageReady.value = true
  })
  preloadSfx('place')

  function begin() {
    status.value = 'playing'
    startedAt = performance.now()
    tickTimer = setInterval(() => {
      elapsedMs.value = performance.now() - startedAt
    }, 100)
    /*
     * 세션을 못 열어도 게임은 계속된다 — 그 경우 랭킹 등록만 건너뛴다.
     *
     * 서버가 돌려준 그림이 지금 판과 다르면(자정을 넘겨 오늘 그림이 바뀐 경우)
     * 세션을 버린다. 그대로 두면 어제 그림을 푼 기록이 오늘 판에 올라간다.
     */
    sessionId = startSlidingSession(levelId, imageId, mode)
      .then((res) => (res.imageId === imageId ? res.sessionId : null))
      .catch(() => null)
  }

  async function finish() {
    clearInterval(tickTimer)
    // 시작도 안 했거나(정답 재생만 본 경우) 중간에 멈춘 시계는 다시 재지 않는다
    if (!voided.value && startedAt > 0) elapsedMs.value = performance.now() - startedAt
    status.value = 'finished'
    sfx.clear()

    // 정답을 본 판은 서버에 물어볼 것도 없다 — 순위를 매기지 않는다
    if (voided.value) {
      result.value = { elapsedMs: elapsedMs.value, rank: null }
      return
    }

    const id = await sessionId
    try {
      result.value = id
        ? await finishSlidingSession(id, moves.value)
        : { elapsedMs: elapsedMs.value, rank: null }
    } catch {
      result.value = { elapsedMs: elapsedMs.value, rank: null }
    }
  }

  /** 한 칸을 민다. 밀 수 없는 칸이면 아무 일도 일어나지 않는다(이동 횟수도 늘지 않는다) */
  function move(index: number) {
    if (status.value === 'finished' || !imageReady.value) return
    // 재생 중에는 손으로 못 민다 — 재생이 민 수와 섞이면 뒤가 어긋난다
    if (replaying.value) return
    apply(index)
  }

  function apply(index: number) {
    const next = moveTile(board.value, index, size)
    if (!next) return

    // 재생은 시간을 재지 않는다
    if (status.value === 'ready' && !replaying.value) begin()
    board.value = next
    moves.value += 1
    sfx.place()

    if (isSolved(next)) void finish()
  }

  function stopReplay() {
    clearTimeout(replayTimer)
    replaying.value = false
  }

  /**
   * 정답 재생 — 지금 배치에서 완성까지 가는 길을 한 수씩 보여 준다.
   *
   * 누르는 순간 이 판은 랭킹에서 빠진다. 시간도 멈춘다 — 재생을 지켜본 시간이
   * 기록에 섞이면 뒤에 '멈추기' 로 이어 풀 때 말이 안 된다.
   */
  function startReplay() {
    if (replaying.value || status.value === 'finished' || !imageReady.value) return

    const plan = solveBoard(board.value, size)
    if (plan.length === 0) return

    voided.value = true
    clearInterval(tickTimer)
    replaying.value = true

    let step = 0
    const tick = () => {
      if (step >= plan.length) {
        stopReplay()
        return
      }
      apply(plan[step] as number)
      step += 1
      // 배속은 재생 도중에도 바뀐다 — 매 수마다 다시 읽는다(그래서 setInterval 이 아니다)
      replayTimer = setTimeout(tick, Math.max(16, Math.round(REPLAY_STEP_MS / speed.value)))
    }
    tick()
  }

  /** 방향키로 밀기 — 빈 칸 쪽으로 들어올 조각을 골라 준다 */
  function moveByDirection(direction: SlidingDirection) {
    const blank = board.value.indexOf(emptyValueOf(size))
    const [dr, dc] = OFFSET[direction]
    const row = Math.floor(blank / size) + dr
    const col = (blank % size) + dc
    if (row < 0 || row >= size || col < 0 || col >= size) return
    move(row * size + col)
  }

  /** 닉네임으로 랭킹 등록. 실패하면 throw — 호출부가 메시지를 보여 준다 */
  async function submit(nickname: string) {
    const id = await sessionId
    if (!id) throw new Error('no session')
    submittedRank.value = await submitSlidingScore(id, nickname)
    return submittedRank.value
  }

  onScopeDispose(() => {
    disposed = true
    clearInterval(tickTimer)
    clearTimeout(replayTimer)
  })

  return {
    board,
    moves,
    elapsedMs,
    status,
    imageReady,
    replaying,
    speed,
    voided,
    result,
    submittedRank,
    move,
    moveByDirection,
    startReplay,
    stopReplay,
    submit,
  }
}
