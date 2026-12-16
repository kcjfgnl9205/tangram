import type { RouteRecordRaw } from 'vue-router'
import { RouteNames } from '@/app/router/router-name'

export const sequenceRoute: RouteRecordRaw = {
  path: 'sequence',
  name: RouteNames.SEQUENCE,
  component: () => import('./ui/SequenceView.vue'),
  meta: {
    titleKey: 'meta.sequence.title',
    descriptionKey: 'meta.sequence.description',
    keywordsKey: 'meta.sequence.keywords',
  },
}
