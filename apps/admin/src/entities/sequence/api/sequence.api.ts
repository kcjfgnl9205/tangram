import { supabase } from '@/shared/lib/supabase'
import type { SequenceRanking } from '@/shared/types/types'

type Result = { success: boolean; error?: string }

const fail = (label: string, error: { message: string }): Result => {
  console.error(`${label} error:`, error)
  return { success: false, error: error.message }
}

/** 모든 판의 랭킹 — 판마다 10위까지만 보관되므로 한 번에 받는다. 순서는 게임 화면과 같다 */
export async function fetchRankings(): Promise<{ rankings: SequenceRanking[]; error?: string }> {
  const { data, error } = await supabase
    .from('sequence_rankings')
    .select('*')
    .order('steps', { ascending: false })
    .order('elapsed_ms', { ascending: true })
    .order('id', { ascending: true })
  if (error) return { rankings: [], error: error.message }
  return { rankings: data ?? [] }
}

export async function deleteRanking(id: number): Promise<Result> {
  const { error } = await supabase.from('sequence_rankings').delete().eq('id', id)
  return error ? fail('deleteRanking', error) : { success: true }
}

export async function clearRankings(board: string): Promise<Result> {
  const { error } = await supabase.from('sequence_rankings').delete().eq('board', board)
  return error ? fail('clearRankings', error) : { success: true }
}
