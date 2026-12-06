import { supabase } from '@/shared/lib/supabase/supabaseClient'
import type { MemoryCategory, MemoryLevel, MemoryRanking } from '@/shared/types'

/** 노출 중인 난이도 — 작은 판부터 */
export const fetchMemoryLevels = async (): Promise<MemoryLevel[]> => {
  const { data, error } = await supabase
    .from('memory_levels')
    .select('*')
    .eq('is_active', true)
    .order('size', { ascending: true })
  if (error) throw new Error(`난이도 조회 실패: ${error.message}`)
  return data ?? []
}

/** 노출 중인 카테고리 */
export const fetchMemoryCategories = async (): Promise<MemoryCategory[]> => {
  const { data, error } = await supabase
    .from('memory_categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true })
  if (error) throw new Error(`카테고리 조회 실패: ${error.message}`)
  return data ?? []
}

export interface MemoryCardImage {
  url: string
  /** null = 미분류 */
  categoryId: number | null
}

/** 노출 중인 카드 앞면 이미지 */
export const fetchMemoryCardImages = async (): Promise<MemoryCardImage[]> => {
  const { data, error } = await supabase
    .from('memory_card_images')
    .select('image_url, category_id')
    .is('deleted_at', null)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true })
  if (error) throw new Error(`카드 이미지 조회 실패: ${error.message}`)
  return (data ?? []).map((row) => ({ url: row.image_url, categoryId: row.category_id }))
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

/** 한 난이도의 Top 10 */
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
