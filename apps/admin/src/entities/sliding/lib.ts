import { getResourceUrl } from '@/shared/lib/storage'

/** 업로드된 이미지는 R2 상대 경로라 CDN 주소로 풀어야 보인다 */
export const slidingImageSrc = (raw: string | null | undefined): string => {
  const v = raw?.trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : getResourceUrl(v)
}

/** n×n 판의 조각 수 — 한 칸은 늘 비어 있다 */
export const tilesOf = (size: number) => size * size - 1

export const formatElapsed = (ms: number): string => {
  const sec = ms / 1000
  const m = Math.floor(sec / 60)
  const s = (sec % 60).toFixed(1).padStart(4, '0')
  return m > 0 ? `${m}:${s}` : `${s}초`
}
