import type { RouteRecordRaw } from 'vue-router'
import { ROUTE_NAME } from '@/shared/config/routes'

export const tangramRoutes: RouteRecordRaw[] = [
  {
    name: ROUTE_NAME.TANGRAMS,
    path: '/tangrams',
    component: () => import('./TangramListPage.vue'),
  },
  {
    name: ROUTE_NAME.TANGRAM_CREATE,
    path: '/tangrams/new',
    component: () => import('./TangramCreatePage.vue'),
  },
]
