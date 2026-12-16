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
    {
      path: 'playground',
      name: RouteNames.PENTOMINO_CREATE,
      component: () => import('./ui/PentominoPlaygroundView.vue'),
      meta: {
        titleKey: 'meta.pentomino.create.title',
        descriptionKey: 'meta.pentomino.create.description',
        keywordsKey: 'meta.pentomino.create.keywords',
        footer: false,
      },
    },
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
