export enum RouteNames {
  LOGIN = 'login',
  SIGNUP = 'signup',

  HOME = 'home',

  TANGRAM_LIST = 'tangramList',
  TANGRAM_DETAIL = 'tangramDetail',
  TANGRAM_CREATE = 'tangramCreate',

  PENTOMINO_LIST = 'pentominoList',
  PENTOMINO_DETAIL = 'pentominoDetail',
  PENTOMINO_CREATE = 'pentominoCreate',
  FAQ = 'faq', // 자주 묻는 질문
  CONTACT = 'contact', // 1:1 문의

  SHOP = 'shop', // 실물 칠교 구매처 모음
  MEMORY = 'memory', // 카드 뒤집기 게임
  SEQUENCE = 'sequence', // 순서 기억 게임
  SLIDING = 'sliding', // 슬라이딩 퍼즐(그림 맞추기)
  SUDOKU = 'sudoku', // 스도쿠

  // 게임 소개 — 규칙·역사·요령을 한 쪽에 모은 위키 성격의 페이지
  GUIDE = 'guide', // 소개 페이지 목록
  GUIDE_TANGRAM = 'guideTangram',
  GUIDE_PENTOMINO = 'guidePentomino',
  GUIDE_MEMORY = 'guideMemory',
  GUIDE_SEQUENCE = 'guideSequence',
  GUIDE_SLIDING = 'guideSliding',
  GUIDE_SUDOKU = 'guideSudoku',

  NOT_FOUND = 'notFound', // 404 페이지
  ERROR = 'error', // 에러 페이지
}
