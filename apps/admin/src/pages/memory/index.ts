import type { RouteRecordRaw } from 'vue-router'
import { ROUTE_NAME } from '@/shared/config/routes'

export const memoryRoute: RouteRecordRaw = {
  name: ROUTE_NAME.MEMORY,
  path: '/memory',
  component: () => import('./MemoryPage.vue'),
}
