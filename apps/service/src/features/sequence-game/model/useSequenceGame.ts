import { onScopeDispose, ref } from 'vue'
import {
  finishSequenceSession,
  startSequenceSession,
  submitSequenceScore,
  type SequenceBoardId,
  type SequenceFinishResult,
} from '@/entities/sequence'
import { sfx } from '@/shared/lib'

/** 보여 주는 속도 — 켜져 있는 시간과 쉬는 시간에 곱한다 */
export const SPEEDS = { slow: 1.5, normal: 1, fast: 0.6 } as const
export type Speed = keyof typeof SPEEDS

/** 칸이 켜져 있는 시간. 순서가 길어질수록 조금씩 빨라지되 너무 빨라지진 않게 */
const litMs = (length: number) => Math.max(260, 560 - length * 20)
/** 칸과 칸 사이 쉬는 시간 — 같은 칸이 연달아 나와도 두 번인 게 보이도록 */
const GAP_MS = 180
/** 한 단계를 맞힌 뒤 다음 순서를 보여 주기 전 숨 돌릴 틈 */
const NEXT_ROUND_MS = 700
/** 눌렀을 때 칸이 반짝이는 시간 */
const PRESS_MS = 180

// 속도가 다르면 다른 게임이다 — 최고 기록도 따로 둔다
const bestKey = (board: string) => `sequence-best-${board}`

// 사생활 보호 모드 등으로 localStorage 가 막혀도 게임은 돌아가야 한다
const readBest = (board: string) => {
  try {
    return Number(localStorage.getItem(bestKey(board)) ?? 0)
  } catch {
    return 0
  }
}
const writeBest = (board: string, value: number) => {
  try {
    localStorage.setItem(bestKey(board), String(value))
  } catch {
    // 저장 실패 시 이번 방문 동안만 유지
  }
}

/**
 * 순서 기억 게임 — 켜지는 칸의 순서를 기억해 그대로 누른다.
 * 맞히면 순서가 한 칸 늘고, 한 번이라도 틀리면 끝난다. 점수는 끝까지 맞힌 순서 길이다.
 */
interface Options {
  board: SequenceBoardId
  tiles: number
  speed: Speed
}

export function useSequenceGame({ board: boardId, tiles, speed }: Options) {
  const board = speed === 'normal' ? String(tiles) : `${tiles}-${speed}`
  const pace = SPEEDS[speed]
  // idle: 시작 전 → showing: 순서 보여 주는 중(입력 무시) → input: 따라 누르는 중 → over
  const status = ref<'idle' | 'showing' | 'input' | 'over'>('idle')
  const lit = ref<number | null>(null)
  const score = ref(0)
  const best = ref(readBest(board))
  const isNewBest = ref(false)
  // 랭킹은 보통 속도만 받는다 — 느리게·빠르게는 연습이라 서버에 세션을 열지 않는다
  const ranked = speed === 'normal'
  // finish 응답 전에는 null — 서버가 시간을 확정해야 순위권인지 안다
  const result = ref<SequenceFinishResult | null>(null)
  const submittedRank = ref<number | null>(null)
  let sessionId: Promise<string | null> | null = null

  let sequence: number[] = []
  let position = 0
  // 다시 시작하거나 화면을 떠나면 진행 중이던 재생을 끊는다
  let run = 0
  const timers = new Set<ReturnType<typeof setTimeout>>()

  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      const id = setTimeout(() => {
        timers.delete(id)
        resolve()
      }, ms)
      timers.add(id)
    })

  const clearTimers = () => {
    timers.forEach(clearTimeout)
    timers.clear()
  }

  async function play() {
    const myRun = run
    status.value = 'showing'
    sequence.push(Math.floor(Math.random() * tiles))
    await wait(NEXT_ROUND_MS)
    for (const index of sequence) {
      if (myRun !== run) return
      lit.value = index
      sfx.tone(index)
      await wait(litMs(sequence.length) * pace)
      lit.value = null
      await wait(GAP_MS * pace)
    }
    if (myRun !== run) return
    position = 0
    status.value = 'input'
  }

  function start() {
    run += 1
    clearTimers()
    sequence = []
    score.value = 0
    isNewBest.value = false
    lit.value = null
    result.value = null
    submittedRank.value = null
    // 세션을 못 열어도 게임은 계속된다 — 그 경우 랭킹 등록만 건너뛴다
    sessionId = ranked ? startSequenceSession(boardId).catch(() => null) : null
    void play()
  }

  function finish() {
    status.value = 'over'
    sfx.fail()
    if (score.value > best.value) {
      best.value = score.value
      isNewBest.value = true
      writeBest(board, score.value)
    }
    void settle()
  }

  async function settle() {
    const myRun = run
    const id = await sessionId
    if (!id) return
    try {
      const settled = await finishSequenceSession(id, score.value)
      // 응답을 기다리는 사이 다시 시작했다면 옛 판의 결과는 버린다
      if (myRun === run) result.value = settled
    } catch {
      // 기록 확정에 실패해도 게임 결과는 화면에 남아 있다
    }
  }

  /** 닉네임으로 랭킹 등록. 실패하면 throw — 호출부가 메시지를 보여 준다 */
  async function submit(nickname: string) {
    const id = await sessionId
    if (!id) throw new Error('no session')
    submittedRank.value = await submitSequenceScore(id, nickname)
    return submittedRank.value
  }

  function press(index: number) {
    if (status.value !== 'input') return
    lit.value = index
    void wait(PRESS_MS).then(() => {
      if (lit.value === index) lit.value = null
    })

    if (sequence[position] !== index) {
      finish()
      return
    }
    sfx.tone(index)
    position += 1
    if (position < sequence.length) return
    score.value = sequence.length
    void play()
  }

  onScopeDispose(() => {
    run += 1
    clearTimers()
  })

  return { status, lit, score, best, isNewBest, result, submittedRank, start, press, submit }
}
