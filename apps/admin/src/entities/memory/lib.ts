import { getResourceUrl } from '@/shared/lib/storage'

/** 업로드된 이미지는 R2 상대 경로라 CDN 주소로 풀어야 보인다 */
export const memoryImageSrc = (raw: string | null | undefined): string => {
  const v = raw?.trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : getResourceUrl(v)
}

/** n×n 한 판에 필요한 짝 수 */
export const pairsOf = (size: number) => (size * size) / 2

export const formatElapsed = (ms: number): string => {
  const sec = ms / 1000
  const m = Math.floor(sec / 60)
  const s = (sec % 60).toFixed(1).padStart(4, '0')
  return m > 0 ? `${m}:${s}` : `${s}초`
}

/** 짝 수가 count 이하인 가장 큰 짝수 n (없으면 0). 예: 18장 → 6, 8장 → 4 */
export const maxSizeFor = (count: number): number => {
  let n = 0
  while (pairsOf(n + 2) <= count && n < 10) n += 2
  return n
}
