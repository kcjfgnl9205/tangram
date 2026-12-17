import { getResourceUrl } from '@/shared/lib'

/** R2 상대 경로는 CDN 주소로, 절대 주소는 그대로 */
export const getSlidingImageUrl = (raw: string | null | undefined): string => {
  const v = raw?.trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : getResourceUrl(v)
}

/**
 * 12345ms → "12.3" 초, 1분 넘으면 "1:02.3"
 *
 * 카드 뒤집기에도 같은 함수가 있다. 엔티티끼리는 서로 import 하지 않는 게
 * 규칙이라 지금은 둘로 둔다 — 세 번째 게임이 같은 걸 쓰면 `shared/lib` 로 올린다.
 */
export const formatElapsed = (ms: number): string => {
  const sec = ms / 1000
  const m = Math.floor(sec / 60)
  const s = (sec % 60).toFixed(1)
  return m > 0 ? `${m}:${s.padStart(4, '0')}` : s
}
