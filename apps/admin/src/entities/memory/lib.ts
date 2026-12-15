import { getResourceUrl } from '@/shared/lib/storage'

/** 업로드된 이미지는 R2 상대 경로라 CDN 주소로 풀어야 보인다 */
export const memoryImageSrc = (raw: string | null | undefined): string => {
  const v = raw?.trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : getResourceUrl(v)
}

/** n×m 한 판에 필요한 짝 수 */
export const pairsOf = (rowCount: number, colCount: number) => (rowCount * colCount) / 2

export const formatElapsed = (ms: number): string => {
  const sec = ms / 1000
  const m = Math.floor(sec / 60)
  const s = (sec % 60).toFixed(1).padStart(4, '0')
  return m > 0 ? `${m}:${s}` : `${s}초`
}
