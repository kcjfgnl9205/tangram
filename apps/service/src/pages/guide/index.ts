import type { RouteRecordRaw } from 'vue-router'
import { RouteNames } from '@/app/router/router-name'

/** 소개 페이지가 있는 게임과 그 라우트 이름 */
export const GUIDE_GAMES = [
  'tangram',
  'pentomino',
  'memory',
  'sequence',
  'sliding',
  'sudoku',
] as const
export type GuideGame = (typeof GUIDE_GAMES)[number]

const ROUTE_NAME: Record<GuideGame, RouteNames> = {
  tangram: RouteNames.GUIDE_TANGRAM,
  pentomino: RouteNames.GUIDE_PENTOMINO,
  memory: RouteNames.GUIDE_MEMORY,
  sequence: RouteNames.GUIDE_SEQUENCE,
  sliding: RouteNames.GUIDE_SLIDING,
  sudoku: RouteNames.GUIDE_SUDOKU,
}

/** 소개 목록 — 푸터에서 들어오는 입구 */
const indexRoute: RouteRecordRaw = {
  path: 'guide',
  name: RouteNames.GUIDE,
  component: () => import('./ui/GuideListView.vue'),
  meta: {
    titleKey: 'meta.guide.index.title',
    descriptionKey: 'meta.guide.index.description',
    keywordsKey: 'meta.guide.index.keywords',
  },
}

/**
 * 게임마다 주소를 따로 둔다 — 라우터 가드가 meta 의 키로 제목·설명을 읽으므로
 * 하나의 `:game` 라우트로 묶으면 게임별 검색 결과를 만들 수 없다.
 */
const gameRoutes: RouteRecordRaw[] = GUIDE_GAMES.map((game) => ({
  path: `guide/${game}`,
  name: ROUTE_NAME[game],
  component: () => import('./ui/GuideView.vue'),
  props: { game },
  meta: {
    titleKey: `meta.guide.${game}.title`,
    descriptionKey: `meta.guide.${game}.description`,
    keywordsKey: `meta.guide.${game}.keywords`,
  },
}))

export const guideRoutes: RouteRecordRaw[] = [indexRoute, ...gameRoutes]

export const GUIDE_ROUTE_NAME = ROUTE_NAME
