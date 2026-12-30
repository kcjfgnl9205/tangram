import { slidingFrom, slidingRpc } from '@/shared/lib/supabase/slidingPending'
import type { SlidingLevel, SlidingRanking } from '@/shared/types'

/** 노출 중인 단계 — 쉬운 것부터 */
export const fetchSlidingLevels = async (): Promise<SlidingLevel[]> => {
  const { data, error } = await slidingFrom('sliding_levels')
    .select('*')
    .eq('is_active', true)
    .order('size', { ascending: true })
  if (error) throw new Error(`단계 목록 조회 실패: ${error.message}`)
  return data ?? []
}

/** 오늘의 이미지 — 시작 전에 보여 주기 위한 것. 세션을 열지 않아 시계가 돌지 않는다 */
export interface SlidingDailyInfo {
  puzzleDate: string
  imageId: number
  imageUrl: string
  thumbnailUrl: string
  author: string | null
  source: string | null
  sourceUrl: string | null
}

export const fetchSlidingDailyInfo = async (): Promise<SlidingDailyInfo | null> => {
  const { data, error } = await slidingRpc('sliding_daily_info', {})
  if (error) throw new Error(`오늘의 이미지 조회 실패: ${error.message}`)
  return (data as SlidingDailyInfo | null) ?? null
}

/** 한 판 크기의 Top 10 — 그날그날 그림이 바뀌어도 순위표는 하나다 */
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

export interface SlidingStartResult {
  sessionId: string
  /** 서버가 정한 오늘 그림. 자정을 넘겼으면 화면의 그림과 다를 수 있다 */
  imageId: number
  puzzleDate: string | null
}

/** 첫 조각을 밀 때 — 서버 타이머가 시작된다. 그림은 서버가 오늘 것으로 정한다 */
export const startSlidingSession = async (levelId: number): Promise<SlidingStartResult> => {
  const { data, error } = await slidingRpc('sliding_start', {
    p_level_id: levelId,
    p_image_id: null,
    p_mode: 'daily',
  })
  if (error || !data) throw new Error(error?.message ?? 'sliding_start failed')
  return data as SlidingStartResult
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
