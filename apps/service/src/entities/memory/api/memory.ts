import { supabase } from '@/shared/lib/supabase/supabaseClient'
import type { MemoryLevel, MemoryRanking, MemoryTheme } from '@/shared/types'

/** 노출 중인 판 — 칸 수가 적은 것부터 */
export const fetchMemoryLevels = async (): Promise<MemoryLevel[]> => {
  const { data, error } = await supabase
    .from('memory_levels')
    .select('*')
    .eq('is_active', true)
    .order('row_count', { ascending: true })
    .order('col_count', { ascending: true })
  if (error) throw new Error(`판 목록 조회 실패: ${error.message}`)
  // 2×6 과 3×4 처럼 행 수가 달라도 칸 수가 같을 수 있어, 쉬운 순서로 다시 세운다
  return (data ?? []).sort((a, b) => a.row_count * a.col_count - b.row_count * b.col_count)
}

/** 노출 중인 테마 */
export const fetchMemoryThemes = async (): Promise<MemoryTheme[]> => {
  const { data, error } = await supabase
    .from('memory_themes')
    .select('*')
    .eq('is_active', true)
    .order('id', { ascending: true })
  if (error) throw new Error(`테마 조회 실패: ${error.message}`)
  return data ?? []
}

export interface MemoryCardImage {
  image_url: string
  /** null 이면 테마 없음 — '전체' 에서만 나온다 */
  theme_id: number | null
}

/** 노출 중인 카드 앞면 이미지 */
export const fetchMemoryCardImages = async (): Promise<MemoryCardImage[]> => {
  const { data, error } = await supabase
    .from('memory_card_images')
    .select('image_url, theme_id')
    .is('deleted_at', null)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true })
  if (error) throw new Error(`카드 이미지 조회 실패: ${error.message}`)
  return data ?? []
}

/** 뒷면 이미지 경로. 없으면 null → 기본 디자인 */
export const fetchMemoryBackImage = async (): Promise<string | null> => {
  const { data, error } = await supabase
    .from('memory_settings')
    .select('back_image_url')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw new Error(`카드 뒷면 조회 실패: ${error.message}`)
  return data?.back_image_url ?? null
}

/** 한 판의 Top 10 */
export const fetchMemoryRankings = async (levelId: number): Promise<MemoryRanking[]> => {
  const { data, error } = await supabase
    .from('memory_rankings')
    .select('*')
    .eq('level_id', levelId)
    .order('elapsed_ms', { ascending: true })
    .order('moves', { ascending: true })
    .order('id', { ascending: true })
    .limit(10)
  if (error) throw new Error(`랭킹 조회 실패: ${error.message}`)
  return data ?? []
}

export interface MemoryFinishResult {
  /** 서버가 잰 걸린 시간 */
  elapsedMs: number
  /** 10위 안이면 순위, 아니면 null */
  rank: number | null
}

/** 첫 카드를 뒤집을 때 — 서버 타이머가 시작된다 */
export const startMemorySession = async (levelId: number): Promise<string> => {
  const { data, error } = await supabase.rpc('memory_start', { p_level_id: levelId })
  if (error || !data) throw new Error(error?.message ?? 'memory_start failed')
  return data
}

/** 모든 짝을 맞췄을 때 — 서버가 시간을 확정하고 순위권인지 알려 준다 */
export const finishMemorySession = async (
  sessionId: string,
  moves: number,
): Promise<MemoryFinishResult> => {
  const { data, error } = await supabase.rpc('memory_finish', {
    p_session_id: sessionId,
    p_moves: moves,
  })
  if (error) throw new Error(error.message)
  return data as unknown as MemoryFinishResult
}

/** 닉네임으로 랭킹 등록 — 등록된 순위를 돌려준다 */
export const submitMemoryScore = async (sessionId: string, nickname: string): Promise<number> => {
  const { data, error } = await supabase.rpc('memory_submit', {
    p_session_id: sessionId,
    p_nickname: nickname,
  })
  if (error || data === null) throw new Error(error?.message ?? 'memory_submit failed')
  return data
}
