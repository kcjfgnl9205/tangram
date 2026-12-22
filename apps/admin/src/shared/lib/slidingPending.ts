import { supabase } from '@/shared/lib/supabase'

/**
 * ⚠ 임시 파일 — `pnpm gen:types` 를 돌리면 **지운다.**
 *
 * 마이그레이션 `20261217000000_create_sliding_puzzle` 를 아직 적용하지 않아
 * 생성된 DB 타입(`packages/shared/src/types/supabase.ts`)에 `sliding_*` 테이블이 없다.
 * 생성 파일을 손으로 고치는 건 금지돼 있으므로(CLAUDE.md), 경계를 푸는 자리를
 * **이 파일 하나**로 몰아 둔다. 펜토미노 카운터에서 쓴 것과 같은 우회다.
 *
 * 되돌리는 법: 마이그레이션 적용 → `pnpm gen:types` → 이 파일을 지우고
 * `shared/types/types` 의 세 타입을 `Database['public']['Tables'][...]['Row']` 로 되돌린 뒤,
 * api 에서 `slidingFrom`·`slidingRpc` 를 `supabase.from`·`supabase.rpc` 로 바꾼다.
 */

export interface SlidingImage {
  id: number
  image_url: string
  thumbnail_url: string
  is_active: boolean
  sort_order: number
  created_at: string
  deleted_at: string | null
  /** 받아 온 곳. 직접 올린 그림은 null */
  source: string | null
  source_id: string | null
  source_url: string | null
  author: string | null
}

export interface SlidingLevel {
  id: number
  size: number
  is_active: boolean
  created_at: string
}

export interface SlidingRanking {
  id: number
  image_id: number
  level_id: number
  nickname: string
  elapsed_ms: number
  moves: number
  created_at: string
}

interface PostgrestError {
  message: string
}

/** 실제로 쓰는 체인 메서드만 선언한다 — any 를 쓰지 않으려고 좁게 적었다 */
interface Query<T> extends PromiseLike<{ data: T[] | null; error: PostgrestError | null }> {
  select(columns: string): Query<T>
  is(column: string, value: null): Query<T>
  eq(column: string, value: string | number | boolean): Query<T>
  gte(column: string, value: string | number): Query<T>
  lte(column: string, value: string | number): Query<T>
  upsert(values: Record<string, unknown>, options?: { onConflict: string }): Query<T>
  order(column: string, options: { ascending: boolean }): Query<T>
  limit(count: number): Query<T>
  insert(values: Record<string, unknown>): Query<T>
  update(values: Record<string, unknown>): Query<T>
  delete(): Query<T>
}

/** 날짜별 오늘의 이미지 */
export interface SlidingDaily {
  puzzle_date: string
  image_id: number
  created_at: string
}

interface SlidingTables {
  sliding_images: SlidingImage
  sliding_levels: SlidingLevel
  sliding_rankings: SlidingRanking
  sliding_daily: SlidingDaily
}

export const slidingFrom = <K extends keyof SlidingTables>(table: K): Query<SlidingTables[K]> =>
  (supabase.from as unknown as (t: string) => Query<SlidingTables[K]>)(table)

type UntypedRpc = (
  name: string,
  params: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: PostgrestError | null }>

// rpc 는 내부에서 this.rest 를 쓰는 메서드라 꺼내 쓰려면 bind 해야 한다
export const slidingRpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc
