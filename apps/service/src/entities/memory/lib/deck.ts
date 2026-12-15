import { getResourceUrl } from '@/shared/lib'

export interface MemoryCardData {
  /** 같은 그림끼리 같은 값 */
  pairId: number
  image: string
  flipped: boolean
  matched: boolean
}

/** n×m 한 판에 필요한 짝 수. 칸 수(row×col)는 짝수여야 한다 */
export const pairsOf = (rowCount: number, colCount: number) => (rowCount * colCount) / 2

export const shuffle = <T>(items: readonly T[]): T[] => {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j] as T, arr[i] as T]
  }
  return arr
}

/** 이미지 풀에서 필요한 짝 수만큼 무작위로 뽑아 짝지어 섞는다 */
export const buildDeck = (images: readonly string[], pairs: number): MemoryCardData[] => {
  const picked = shuffle(images).slice(0, pairs)
  const cards = picked.flatMap((image, pairId) => [
    { pairId, image, flipped: false, matched: false },
    { pairId, image, flipped: false, matched: false },
  ])
  return shuffle(cards)
}

/** R2 상대 경로는 CDN 주소로, 절대 주소는 그대로 */
export const getMemoryImageUrl = (raw: string | null | undefined): string => {
  const v = raw?.trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : getResourceUrl(v)
}

/** 12345ms → "12.3" 초, 1분 넘으면 "1:02.3" */
export const formatElapsed = (ms: number): string => {
  const sec = ms / 1000
  const m = Math.floor(sec / 60)
  const s = (sec % 60).toFixed(1)
  return m > 0 ? `${m}:${s.padStart(4, '0')}` : s
}
