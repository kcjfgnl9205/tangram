import type { RouteRecordRaw } from 'vue-router'
import { ROUTE_NAME } from '@/shared/config/routes'

export const sudokuRoute: RouteRecordRaw = {
  name: ROUTE_NAME.SUDOKU,
  path: '/sudoku',
  component: () => import('./SudokuPage.vue'),
}
