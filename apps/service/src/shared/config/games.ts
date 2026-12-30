import registry from './games.json'

/**
 * 게임 목록의 단일 출처. 게임을 추가하면 games.json 에 한 항목을 넣는다.
 *
 * TS 가 아니라 JSON 인 이유 — 빌드 스크립트(scripts/*.mjs)와 e2e 도 같은 목록을 읽는다.
 *
 * - 적힌 순서가 곧 메뉴 순서이고, 홈은 category 로 묶어 같은 순서로 보여 준다
 * - 키(id)는 주소(`/ko/<id>`)와 번역 키(`home.<id>`, `header.nav.<id>`, `guide.<id>`)로 쓴다
 * - route 는 게임 첫 화면의 라우트 이름(RouteNames 의 값)이다
 * - playground 는 도안 목록과 만들기 화면(`/<id>/playground`)이 있는 게임이다
 * - updated / guideUpdated 는 사이트맵의 lastmod — 내용이 바뀔 때 올린다
 */
export type GameId = keyof typeof registry.games

export const GAME_IDS = Object.keys(registry.games) as GameId[]
export const GAMES = GAME_IDS.map((id) => ({ id, ...registry.games[id] }))
export const GAME_CATEGORIES = registry.categories.map((id) => ({
  id,
  games: GAMES.filter((game) => game.category === id),
}))
