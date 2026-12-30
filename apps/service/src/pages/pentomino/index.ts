import { RouterView, type RouteRecordRaw } from 'vue-router'
import { RouteNames } from '@/app/router/router-name'

export const pentominoRoute: RouteRecordRaw = {
  path: 'pentomino',
  component: RouterView,
  children: [
    {
      path: '',
      name: RouteNames.PENTOMINO_LIST,
      component: () => import('./ui/PentominoListView.vue'),
      meta: {
        titleKey: 'meta.pentomino.list.title',
        descriptionKey: 'meta.pentomino.list.description',
        keywordsKey: 'meta.pentomino.list.keywords',
      },
    },
    // 사용자 도안 만들기는 닫았다 — 예전 주소로 오면 목록으로 보낸다
    { path: 'playground', redirect: { name: RouteNames.PENTOMINO_LIST } },
    {
      path: ':id',
      name: RouteNames.PENTOMINO_DETAIL,
      component: () => import('./ui/PentominoDetailView.vue'),
      meta: {
        titleKey: 'meta.pentomino.detail.title',
        descriptionKey: 'meta.pentomino.detail.description',
        keywordsKey: 'meta.pentomino.list.keywords',
        footer: false,
      },
    },
  ],
}
