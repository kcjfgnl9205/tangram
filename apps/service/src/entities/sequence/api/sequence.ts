import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '@/shared/lib/supabase/supabaseClient'

/** 판 — 코드에 고정된 세 가지. DB 의 board 컬럼 값과 같다 */
export type SequenceBoardId = 'easy' | 'normal' | 'hard'

export interface SequenceRanking {
  id: number
  board: SequenceBoardId
  nickname: string
  steps: number
  elapsed_ms: number
  created_at: string
}

export interface SequenceFinishResult {
  /** 서버가 잰 걸린 시간 */
  elapsedMs: number
  /** 10위 안이면 순위, 아니면 null */
  rank: number | null
}

/**
 * 생성된 DB 타입에 아직 순서 기억 테이블·RPC 가 없다.
 * 마이그레이션 `20261216000002_create_sequence_game` 을 적용하고 `pnpm gen:types` 를
 * 돌리면 이 우회를 지우고 `supabase` 를 그대로 쓸 수 있다.
 */
const db = supabase as unknown as SupabaseClient

/** 한 판의 Top 10 — 단계 높은 순, 같으면 빠른 순 */
export const fetchSequenceRankings = async (board: SequenceBoardId): Promise<SequenceRanking[]> => {
  const { data, error } = await db
    .from('sequence_rankings')
    .select('*')
    .eq('board', board)
    .order('steps', { ascending: false })
    .order('elapsed_ms', { ascending: true })
    .order('id', { ascending: true })
    .limit(10)
  if (error) throw new Error(`랭킹 조회 실패: ${error.message}`)
  return (data ?? []) as SequenceRanking[]
}

/** 게임을 시작할 때 — 서버 타이머가 시작된다 */
export const startSequenceSession = async (board: SequenceBoardId): Promise<string> => {
  const { data, error } = await db.rpc('sequence_start', { p_board: board })
  if (error || !data) throw new Error(error?.message ?? 'sequence_start failed')
  return data as string
}

/** 틀려서 끝났을 때 — 서버가 시간을 확정하고 순위권인지 알려 준다 */
export const finishSequenceSession = async (
  sessionId: string,
  steps: number,
): Promise<SequenceFinishResult> => {
  const { data, error } = await db.rpc('sequence_finish', {
    p_session_id: sessionId,
    p_steps: steps,
  })
  if (error) throw new Error(error.message)
  return data as SequenceFinishResult
}

/** 닉네임으로 랭킹 등록 — 등록된 순위를 돌려준다 */
export const submitSequenceScore = async (sessionId: string, nickname: string): Promise<number> => {
  const { data, error } = await db.rpc('sequence_submit', {
    p_session_id: sessionId,
    p_nickname: nickname,
  })
  if (error || data === null) throw new Error(error?.message ?? 'sequence_submit failed')
  return data as number
}

/** 12.3 / 1:05.2 — 랭킹 시간 표기 */
export const formatSequenceElapsed = (ms: number): string => {
  const sec = ms / 1000
  const m = Math.floor(sec / 60)
  const s = (sec % 60).toFixed(1)
  return m > 0 ? `${m}:${s.padStart(4, '0')}` : s
}
