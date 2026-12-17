import { slidingFrom, slidingRpc } from '@/shared/lib/supabase/slidingPending'
import type { SlidingImage, SlidingLevel, SlidingRanking } from '@/shared/types'

/** 노출 중인 단계 — 쉬운 것부터 */
export const fetchSlidingLevels = async (): Promise<SlidingLevel[]> => {
  const { data, error } = await slidingFrom('sliding_levels')
    .select('*')
    .eq('is_active', true)
    .order('size', { ascending: true })
  if (error) throw new Error(`단계 목록 조회 실패: ${error.message}`)
  return data ?? []
}

/** 노출 중인 그림 — 관리자가 정한 순서대로 */
export const fetchSlidingImages = async (): Promise<SlidingImage[]> => {
  const { data, error } = await slidingFrom('sliding_images')
    .select('*')
    .is('deleted_at', null)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true })
  if (error) throw new Error(`그림 조회 실패: ${error.message}`)
  return data ?? []
}

/** 한 단계의 Top 10 */
export const fetchSlidingRankings = async (levelId: number): Promise<SlidingRanking[]> => {
  const { data, error } = await slidingFrom('sliding_rankings')
    .select('*')
    .eq('level_id', levelId)
    .order('elapsed_ms', { ascending: true })
    .order('moves', { ascending: true })
    .order('id', { ascending: true })
    .limit(10)
  if (error) throw new Error(`랭킹 조회 실패: ${error.message}`)
  return data ?? []
}

export interface SlidingFinishResult {
  /** 서버가 잰 걸린 시간 */
  elapsedMs: number
  /** 10위 안이면 순위, 아니면 null */
  rank: number | null
}

/** 첫 조각을 밀 때 — 서버 타이머가 시작된다 */
export const startSlidingSession = async (levelId: number): Promise<string> => {
  const { data, error } = await slidingRpc('sliding_start', { p_level_id: levelId })
  if (error || !data) throw new Error(error?.message ?? 'sliding_start failed')
  return data as string
}

/** 그림을 다 맞췄을 때 — 서버가 시간을 확정하고 순위권인지 알려 준다 */
export const finishSlidingSession = async (
  sessionId: string,
  moves: number,
): Promise<SlidingFinishResult> => {
  const { data, error } = await slidingRpc('sliding_finish', {
    p_session_id: sessionId,
    p_moves: moves,
  })
  if (error) throw new Error(error.message)
  return data as SlidingFinishResult
}

/** 닉네임으로 랭킹 등록 — 등록된 순위를 돌려준다 */
export const submitSlidingScore = async (sessionId: string, nickname: string): Promise<number> => {
  const { data, error } = await slidingRpc('sliding_submit', {
    p_session_id: sessionId,
    p_nickname: nickname,
  })
  if (error || data === null) throw new Error(error?.message ?? 'sliding_submit failed')
  return data as number
}
