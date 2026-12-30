import { ROUTE_NAME } from './routes'

export interface NavLink {
  name: ROUTE_NAME
  label: string
  icon?: string // shared/assets/icons/ 파일명 (확장자 제외)
  activeNames?: ROUTE_NAME[] // 이 메뉴를 활성화할 추가 라우트 (detail 등)
  children?: NavLink[]
}

export interface NavDivider {
  divider: true
  label?: string
}

export type NavItem = NavLink | NavDivider

export const navigation: NavItem[] = [
  { name: ROUTE_NAME.HOME, label: '대시보드' },

  { divider: true, label: '운영' },
  { name: ROUTE_NAME.USERS, label: '유저 관리' },
  { name: ROUTE_NAME.CONTACTS, label: '문의사항 관리', activeNames: [ROUTE_NAME.CONTACT_DETAIL] },
  { name: ROUTE_NAME.METADATA, label: '메타데이터 관리' },

  // 게임이 늘 때 여기 끝에 붙인다 — 위 '운영' 과 섞이면 메뉴가 다시 뒤죽박죽이 된다
  { divider: true, label: '게임' },
  {
    name: ROUTE_NAME.TANGRAMS,
    label: '칠교놀이 관리',
    activeNames: [ROUTE_NAME.TANGRAM_CREATE],
  },
  {
    name: ROUTE_NAME.PENTOMINO,
    label: '펜토미노 관리',
    activeNames: [ROUTE_NAME.PENTOMINO_CREATE],
  },
  { name: ROUTE_NAME.MEMORY, label: '카드게임 관리' },
  { name: ROUTE_NAME.SEQUENCE, label: '순서 기억 관리' },
  { name: ROUTE_NAME.SLIDING, label: '그림 맞추기 관리' },
  { name: ROUTE_NAME.SUDOKU, label: '스도쿠 관리' },
]

export const bottomNavigation: NavLink[] = [
  { name: ROUTE_NAME.UI_COMPONENTS, label: 'UI 컴포넌트' },
]
