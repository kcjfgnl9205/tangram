import type { RouteRecordRaw } from 'vue-router'
import { RouteNames } from '@/app/router/router-name'

export const memoryRoute: RouteRecordRaw = {
  path: 'memory',
  name: RouteNames.MEMORY,
  component: () => import('./ui/MemoryView.vue'),
  meta: {
    titleKey: 'meta.memory.title',
    descriptionKey: 'meta.memory.description',
    keywordsKey: 'meta.memory.keywords',
  },
}
