import type { RouteRecordRaw } from 'vue-router'
import { ROUTE_NAME } from '@/shared/config/routes'

export const pentominoRoutes: RouteRecordRaw[] = [
  {
    name: ROUTE_NAME.PENTOMINO,
    path: '/pentomino',
    component: () => import('./PentominoListPage.vue'),
  },
  {
    name: ROUTE_NAME.PENTOMINO_CREATE,
    path: '/pentomino/new',
    component: () => import('./PentominoCreatePage.vue'),
  },
]
