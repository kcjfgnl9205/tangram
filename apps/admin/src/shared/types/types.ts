import type { Database } from '@/shared/lib/supabase'

// =====================================
// 다국어 설정
// =====================================
export type Locale = 'ko' | 'en'

export interface LocaleSelect {
  value: Locale
  label: string
}

// =====================================
// UI 타입
// =====================================
export type BadgeType = 'yellow' | 'red' | 'green'

// =====================================
// 캔버스 좌표
// =====================================
export interface Point {
  x: number
  y: number
}

// =====================================
// 다국어 메타 (Translation Meta)
// =====================================
export type TranslationMeta = Database['public']['Tables']['translation_meta']['Row']
export type TranslationMetaInsert = Omit<TranslationMeta, 'id' | 'created_at'>
export type TranslationMetaUpdate = Partial<
  Omit<TranslationMeta, 'id' | 'created_at' | 'updated_at'>
>

// =====================================
// 유저 (Profile)
// =====================================
export type Profile = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert = Omit<Profile, 'id' | 'created_at' | 'updated_at'>
export type ProfileUpdate = Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>

// =====================================
// 문의사항 (Contact)
// =====================================
export enum CONTACT_STATUS {
  REQUEST = 1,
  COMPLETED = 2,
}

export const CONTACT_STATUS_LABEL: Record<number, string> = {
  [CONTACT_STATUS.REQUEST]: '신청',
  [CONTACT_STATUS.COMPLETED]: '답변완료',
}

export type Contact = Database['public']['Tables']['contacts']['Row']
export type ContactInsert = Omit<Contact, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>
export type ContactUpdate = Partial<Omit<Contact, 'id' | 'created_at' | 'updated_at'>>

// =====================================
// 칠교놀이 (Tangram)
// =====================================
export type Tangram = Database['public']['Tables']['tangrams']['Row']
export type TangramInsert = Omit<Tangram, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>
export type TangramUpdate = Partial<
  Omit<Tangram, 'id' | 'created_at' | 'updated_at' | 'deleted_at' | 'user_id'>
>
export type TangramPayload = Pick<
  Tangram,
  'key' | 'json_url' | 'thumbnail_url' | 'difficulty' | 'show_answer_preview'
>

// =====================================
// 펜토미노 (Pentomino)
// =====================================
/**
 * `pieces` 는 DB 의 CHECK(is_valid_pentomino_pieces) 가 `{조각이름: 개수}` 꼴을 보장한다.
 * 생성 타입의 재귀적인 `Json` 을 그대로 쓰면 ref 안에서 타입 전개가 터진다(TS2589).
 */
export type PentominoPieceCounts = Partial<Record<string, number>>

export type Pentomino = Omit<Database['public']['Tables']['pentominos']['Row'], 'pieces'> & {
  pieces: PentominoPieceCounts
}
// 칠교와 달리 생성 타입은 DB 의 Insert 를 그대로 쓴다 — 기본값이 있는 열(view_count 등)을 빼고 넣을 수 있다
export type PentominoInsert = Omit<
  Database['public']['Tables']['pentominos']['Insert'],
  'pieces'
> & { pieces: PentominoPieceCounts }
export type PentominoUpdate = Omit<
  Database['public']['Tables']['pentominos']['Update'],
  'pieces'
> & { pieces?: PentominoPieceCounts }

// =====================================
// 구매처 (Shop Link)
// =====================================
export type ShopLink = Database['public']['Tables']['shop_links']['Row']
export type ShopLinkInsert = Database['public']['Tables']['shop_links']['Insert']
export type ShopLinkUpdate = Database['public']['Tables']['shop_links']['Update']

// =====================================
// 카드 뒤집기 게임 (Memory Game)
// =====================================
export type MemoryCardImage = Database['public']['Tables']['memory_card_images']['Row']
export type MemoryLevel = Database['public']['Tables']['memory_levels']['Row']
export type MemoryRanking = Database['public']['Tables']['memory_rankings']['Row']

// 슬라이딩 퍼즐(그림 맞추기)
// ⚠ `pnpm gen:types` 전까지는 손으로 적은 타입을 쓴다. 재생성한 뒤에는 아래 한 줄을 지우고
//    Database['public']['Tables']['sliding_images']['Row'] 형태로 되돌린다
//    (`shared/lib/slidingPending.ts` 참고).
export type { SlidingImage, SlidingLevel, SlidingRanking } from '@/shared/lib/slidingPending'
