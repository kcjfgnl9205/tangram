import type { RouteRecordRaw } from 'vue-router'
import { RouteNames } from '@/app/router/router-name'

export const sudokuRoute: RouteRecordRaw = {
  path: 'sudoku',
  name: RouteNames.SUDOKU,
  component: () => import('./ui/SudokuView.vue'),
  meta: {
    titleKey: 'meta.sudoku.title',
    descriptionKey: 'meta.sudoku.description',
    keywordsKey: 'meta.sudoku.keywords',
  },
}
