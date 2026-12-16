import { watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { updateOgTag } from '../utils/meta'

/**
 * 데이터를 받은 뒤에야 정해지는 페이지 제목(도안 상세 등)을 문서 제목에 반영한다.
 *
 * 라우터 가드가 먼저 일반 제목("펜토미노 풀기")을 넣으므로, 그 뒤(flush: 'post')에 덮어쓴다.
 * 언어를 바꾸면 가드가 다시 일반 제목으로 되돌리므로 경로 변화도 함께 지켜본다.
 * 빈 문자열이면 가드가 넣은 제목을 그대로 둔다.
 */
export function useDocumentTitle(title: Ref<string>) {
  const route = useRoute()
  watch(
    [title, () => route.fullPath],
    ([value]) => {
      if (!value) return
      document.title = value
      updateOgTag('og:title', value)
    },
    { immediate: true, flush: 'post' },
  )
}
