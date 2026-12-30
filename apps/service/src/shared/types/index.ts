import type { SUPPORTED_LOCALES } from '@/app/router'
import type { Database } from '@tangram/shared'

// 다국어 설정
export type Locale = (typeof SUPPORTED_LOCALES)[number]
export interface LocaleSelect {
  value: Locale
  label: string
}

// UI타입
export type BadgeType = 'yellow' | 'red' | 'green'

// 캔버스 좌표
export interface Point {
  x: number
  y: number
}

// 다국어 메타
export type TranslationMeta = Database['public']['Tables']['translation_meta']['Row']
export type TranslationMetaInsert = Omit<TranslationMeta, 'id' | 'created_at'>
export type TranslationMetaUpdate = Partial<
  Omit<TranslationMeta, 'id' | 'created_at' | 'updated_at'>
>

// 유저
export type Profile = Database['public']['Tables']['profiles']['Row']

// 문의하기
export enum CONTACT_STATUS {
  REQUEST = 1,
  COMPLETED = 2,
}
export const CONTACT_STATUS_LABEL: Record<number, string> = {
  [CONTACT_STATUS.REQUEST]: '신청',
  [CONTACT_STATUS.COMPLETED]: '답변완료',
}
export type Contact = Database['public']['Tables']['contacts']['Row']
export type ContactUpdate = Pick<Contact, 'email' | 'title' | 'contents'>

// 칠교놀이
export type Tangram = Database['public']['Tables']['tangrams']['Row']
export type TangramPayload = Pick<
  Tangram,
  'json_url' | 'thumbnail_url' | 'difficulty' | 'show_answer_preview'
> & {
  // 사용자 도안은 title 로 식별한다. key(=번역 키)는 운영자가 공식 승격할 때만 채운다.
  title: string
  title_lang: Locale
}

// 펜토미노
// `pieces` 는 DB CHECK(is_valid_pentomino_pieces)가 `{조각이름: 개수}` 꼴을 보장한다.
// 생성 타입의 재귀적인 Json 을 그대로 쓰면 ref 안에서 타입 전개가 터진다(TS2589).
export type PentominoPieceCounts = Partial<Record<string, number>>
export type Pentomino = Omit<Database['public']['Tables']['pentominos']['Row'], 'pieces'> & {
  pieces: PentominoPieceCounts
}

// 구매처

// 카드 뒤집기 게임
export type MemoryTheme = Database['public']['Tables']['memory_themes']['Row']
export type MemoryLevel = Database['public']['Tables']['memory_levels']['Row']
export type MemoryRanking = Database['public']['Tables']['memory_rankings']['Row']

// 슬라이딩 퍼즐(그림 맞추기)
// ⚠ `pnpm gen:types` 전까지는 손으로 적은 타입을 쓴다. 재생성한 뒤에는 아래 한 줄을 지우고
//    Database['public']['Tables']['sliding_images']['Row'] 형태로 되돌린다
//    (`shared/lib/supabase/slidingPending.ts` 참고).
export type {
  SlidingImage,
  SlidingLevel,
  SlidingRanking,
} from '@/shared/lib/supabase/slidingPending'
