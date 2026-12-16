// 서비스(apps/service)와 어드민(apps/admin)이 함께 쓰는 코드.
// Supabase DB 타입은 `pnpm gen:types` 로 재생성한다.
//
// 여기는 타입만 둔다. vue 에 기대는 코드는 하위 경로로 나눠 내보낸다 —
// 타입만 쓰는 쪽이 컴포넌트까지 끌고 오지 않게 하기 위해서다.
//   import { PentominoCanvas } from '@tangram/shared/pentomino'
export type * from './types/supabase'
