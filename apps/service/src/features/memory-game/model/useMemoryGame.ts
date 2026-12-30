import { computed, onScopeDispose, ref } from 'vue'
import {
  buildDeck,
  getMemoryImageUrl,
  finishMemorySession,
  startMemorySession,
  submitMemoryScore,
  type MemoryFinishResult,
} from '@/entities/memory'
import { preloadSfx, sfx } from '@/shared/lib'

interface Options {
  levelId: number
  /** 이 판에 필요한 짝 수 (row×col÷2) */
  pairs: number
  /** 이미지 풀 — 필요한 짝 수보다 많거나 같아야 한다 */
  images: string[]
}

/** 틀렸을 때 두 장을 보여 주는 시간. 기억할 틈은 주되 지루하지 않게 */
const MISMATCH_DELAY_MS = 800

/** 카드가 도는 시간 — MemoryCard 의 duration-300 과 같다 */
const FLIP_MS = 300

/** 뒷면이 한 번 그려져야 뒤집히는 모습이 보인다. 이미지가 캐시에 있어도 이만큼은 기다린다 */
const CLOSED_MS = 200

/** 시작 전에 전체를 보여 주는 시간. 카드가 많을수록 길게, 너무 길어지진 않게 */
const previewMs = (cardCount: number) => FLIP_MS + Math.min(6000, 1500 + cardCount * 60)

/** 이미지가 늦게 뜨면 미리보기 시간이 헛되이 흐른다 — 다 받은 뒤에 시작한다(최대 3초 대기) */
const preloadImages = (urls: string[]) =>
  Promise.race([
    Promise.all(
      urls.map(
        (url) =>
          new Promise<void>((resolve) => {
            const img = new Image()
            img.onload = img.onerror = () => resolve()
            img.src = getMemoryImageUrl(url)
          }),
      ),
    ),
    new Promise<void>((resolve) => setTimeout(resolve, 3000)),
  ])

export function useMemoryGame({ levelId, pairs, images }: Options) {
  // 뒷면으로 깔고, 이미지를 다 받으면 한꺼번에 뒤집어 미리 보여 준다
  const cards = ref(buildDeck(images, pairs))
  const moves = ref(0)
  const elapsedMs = ref(0)
  // preview: 뒷면 → 전체 공개 중(입력 무시) → ready: 첫 카드를 누르면 시작 → playing → finished
  const status = ref<'preview' | 'ready' | 'playing' | 'finished'>('preview')
  // finish 응답 전에는 null — 서버가 시간을 확정할 때까지 결과를 확정하지 않는다
  const result = ref<MemoryFinishResult | null>(null)
  const submittedRank = ref<number | null>(null)

  let locked = false
  let opened: number[] = []
  let startedAt = 0
  let tickTimer: ReturnType<typeof setInterval> | undefined
  let mismatchTimer: ReturnType<typeof setTimeout> | undefined
  let previewTimer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  let sessionId: Promise<string | null> | null = null

  const matchedCount = computed(() => cards.value.filter((c) => c.matched).length)

  async function runPreview() {
    await Promise.all([
      preloadImages([...new Set(cards.value.map((c) => c.image))]),
      new Promise((resolve) => setTimeout(resolve, CLOSED_MS)),
    ])
    if (disposed) return
    cards.value.forEach((c) => (c.flipped = true))
    previewTimer = setTimeout(() => {
      cards.value.forEach((c) => (c.flipped = false))
      status.value = 'ready'
    }, previewMs(cards.value.length))
  }
  void runPreview()
  preloadSfx('flip')

  function begin() {
    status.value = 'playing'
    startedAt = performance.now()
    tickTimer = setInterval(() => {
      elapsedMs.value = performance.now() - startedAt
    }, 100)
    // 세션을 못 열어도 게임은 계속된다 — 그 경우 랭킹 등록만 건너뛴다
    sessionId = startMemorySession(levelId).catch(() => null)
  }

  async function finish() {
    clearInterval(tickTimer)
    elapsedMs.value = performance.now() - startedAt
    status.value = 'finished'
    sfx.clear()

    const id = await sessionId
    try {
      result.value = id
        ? await finishMemorySession(id, moves.value)
        : { elapsedMs: elapsedMs.value, rank: null }
    } catch {
      result.value = { elapsedMs: elapsedMs.value, rank: null }
    }
  }

  function resolvePair([a, b]: number[]) {
    const first = cards.value[a]
    const second = cards.value[b]
    if (!first || !second) return
    moves.value += 1

    if (first.pairId === second.pairId) {
      first.matched = second.matched = true
      sfx.match()
      if (matchedCount.value === cards.value.length) void finish()
      return
    }

    sfx.mismatch()
    locked = true
    mismatchTimer = setTimeout(() => {
      first.flipped = second.flipped = false
      locked = false
    }, MISMATCH_DELAY_MS)
  }

  function flip(index: number) {
    const card = cards.value[index]
    if (!card || locked || card.flipped || card.matched) return
    if (status.value === 'preview' || status.value === 'finished') return
    if (status.value === 'ready') begin()

    card.flipped = true
    sfx.flip()
    opened.push(index)
    if (opened.length < 2) return
    const pair = opened
    opened = []
    resolvePair(pair)
  }

  /** 닉네임으로 랭킹 등록. 실패하면 throw — 호출부가 메시지를 보여 준다 */
  async function submit(nickname: string) {
    const id = await sessionId
    if (!id) throw new Error('no session')
    submittedRank.value = await submitMemoryScore(id, nickname)
    return submittedRank.value
  }

  onScopeDispose(() => {
    disposed = true
    clearTimeout(previewTimer)
    clearInterval(tickTimer)
    clearTimeout(mismatchTimer)
  })

  return { cards, moves, elapsedMs, status, result, submittedRank, flip, submit }
}
