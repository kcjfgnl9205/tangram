import type { RouteRecordRaw } from 'vue-router'
import { ROUTE_NAME } from '@/shared/config/routes'

export const sequenceRoute: RouteRecordRaw = {
  name: ROUTE_NAME.SEQUENCE,
  path: '/sequence',
  component: () => import('./SequencePage.vue'),
}
