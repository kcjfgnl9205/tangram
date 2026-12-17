import { watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { updateMetaTag, updateOgTag } from '../utils/meta'

/**
 * 데이터를 받은 뒤에야 정해지는 페이지 제목(도안 상세 등)을 문서 제목에 반영한다.
 *
 * 라우터 가드가 먼저 일반 제목("펜토미노 풀기")을 넣으므로, 그 뒤(flush: 'post')에 덮어쓴다.
 * 언어를 바꾸면 가드가 다시 일반 제목으로 되돌리므로 경로 변화도 함께 지켜본다.
 * 빈 문자열이면 가드가 넣은 제목을 그대로 둔다.
 *
 * description 도 같이 받는다 — 도안이 수백 개인데 설명이 전부 같으면 검색엔진이
 * 중복 페이지로 묶는다. 빌드 때 미리 그려 두는 HTML(scripts/seo-prerender.mjs)도
 * 같은 문구를 쓰므로, 한쪽 형식을 바꾸면 다른 쪽도 맞춰야 한다.
 */
export function useDocumentTitle(title: Ref<string>, description?: Ref<string>) {
  const route = useRoute()
  watch(
    [title, description ?? title, () => route.fullPath],
    ([value]) => {
      if (!value) return
      document.title = value
      updateOgTag('og:title', value)

      const desc = description?.value
      if (!desc) return
      updateMetaTag('description', desc)
      updateOgTag('og:description', desc)
    },
    { immediate: true, flush: 'post' },
  )
}
