import type { RouteRecordRaw } from 'vue-router'
import { RouteNames } from '@/app/router/router-name'

export const slidingRoute: RouteRecordRaw = {
  path: 'sliding',
  name: RouteNames.SLIDING,
  component: () => import('./ui/SlidingView.vue'),
  meta: {
    titleKey: 'meta.sliding.title',
    descriptionKey: 'meta.sliding.description',
    keywordsKey: 'meta.sliding.keywords',
  },
}
