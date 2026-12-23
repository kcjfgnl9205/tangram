/**
 * 공유 링크에 붙는 UTM — 어디서 어떻게 퍼진 링크인지 여기 한 곳에서 정한다.
 *
 * 값의 뜻과 전체 목록은 `docs/utm.md` 가 소유한다. 여기에 값을 늘리면 그 문서도
 * 같이 고쳐야 한다 — 안 그러면 GA 에서 지표를 읽는 쪽이 무슨 값인지 알 수 없다.
 *
 * `href` 를 인자로 받는 이유 — `window` 를 읽지 않아야 순수 함수로 남고,
 * 부르는 쪽이 "어느 주소를 공유하는지" 를 명시하게 된다.
 */

/** 공유 버튼으로 생긴 링크임을 나타낸다. 광고·뉴스레터 등 다른 출처와 섞이지 않게 고정 */
export const SHARE_SOURCE = 'share'

/** 공유 기능 전체를 한 덩어리로 보기 위한 캠페인 이름 */
export const SHARE_CAMPAIGN = 'game-share'

/** 무엇을 눌러 퍼진 링크인가 — 늘릴 때 docs/utm.md 의 표도 함께 늘린다 */
export type ShareMedium = 'copy' | 'qr'

/**
 * 주어진 주소에 공유용 UTM 을 붙여 돌려준다.
 *
 * @param href    공유할 페이지 주소 (보통 `window.location.href`)
 * @param medium  무엇을 눌렀는지 — 링크 복사면 `copy`, QR 이면 `qr`
 * @param content 어떤 판/도안인지 구분할 값. 없으면 붙이지 않는다
 */
export function buildShareUrl(href: string, medium: ShareMedium, content?: string | number) {
  const url = new URL(href)
  url.searchParams.set('utm_source', SHARE_SOURCE)
  url.searchParams.set('utm_medium', medium)
  url.searchParams.set('utm_campaign', SHARE_CAMPAIGN)

  // 빈 문자열까지 걸러 낸다 — `utm_content=` 만 붙은 링크는 GA 에서 잡음이 된다
  if (content !== undefined && String(content) !== '') {
    url.searchParams.set('utm_content', String(content))
  }

  return url.toString()
}
