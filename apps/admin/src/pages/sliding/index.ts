import type { RouteRecordRaw } from 'vue-router'
import { ROUTE_NAME } from '@/shared/config/routes'

export const slidingRoute: RouteRecordRaw = {
  name: ROUTE_NAME.SLIDING,
  path: '/sliding',
  component: () => import('./SlidingPage.vue'),
}
