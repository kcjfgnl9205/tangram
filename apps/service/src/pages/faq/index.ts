import type { RouteRecordRaw } from 'vue-router'
import { RouteNames } from '@/app/router/router-name'

export const faqRoute: RouteRecordRaw = {
  path: 'faq',
  name: RouteNames.FAQ,
  component: () => import('./ui/FaqView.vue'),
  meta: {
    titleKey: 'meta.faq.title',
    descriptionKey: 'meta.faq.description',
    keywordsKey: 'meta.faq.keywords',
  },
}
