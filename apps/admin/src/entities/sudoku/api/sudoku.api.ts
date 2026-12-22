import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '@/shared/lib/supabase'

/**
 * 생성된 DB 타입에 아직 스도쿠 테이블·RPC 가 없다.
 * 마이그레이션 적용 후 `pnpm gen:types` 를 돌리면 이 우회를 지울 수 있다.
 */
const db = supabase as unknown as SupabaseClient

type Result = { success: boolean; error?: string }

const fail = (label: string, error: { message: string }): Result => {
  console.error(`${label} error:`, error)
  return { success: false, error: error.message }
}

export type SudokuDifficulty = 'easy' | 'normal' | 'hard'

export const DIFFICULTY_LABEL: Record<SudokuDifficulty, string> = {
  easy: '쉬움',
  normal: '보통',
  hard: '어려움',
}

export interface SudokuLevel {
  id: number
  size: number
  difficulty: SudokuDifficulty
  box_rows: number
  box_cols: number
  givens_min: number
  givens_max: number
  symbol_set: 'shape' | 'number'
  is_active: boolean
  created_at: string
}

export interface SudokuRankingRow {
  id: number
  puzzle_id: number
  nickname: string
  elapsed_ms: number
  created_at: string
}

export interface SudokuRecentRow {
  level_id: number
  size: number
  difficulty: SudokuDifficulty
  puzzle_date: string
  puzzle_id: number
  /** 이 문제로 올라온 기록 수 */
  rank_count: number
}

/** 관리자가 들여다보는 문제 한 판. 정답까지 들어 있어 관리자 전용 RPC 로만 온다 */
export interface SudokuPuzzleDetail {
  puzzleId: number
  puzzleDate: string | null
  levelId: number
  size: number
  boxRows: number
  boxCols: number
  difficulty: SudokuDifficulty
  symbolSet: 'shape' | 'number'
  /** size*size 글자. 빈 칸은 '.' */
  givens: string
  solution: string
  createdAt: string
}

export interface SudokuPoolRow {
  level_id: number
  size: number
  difficulty: SudokuDifficulty
  total: number
}

// ───────────── 단계 ─────────────

export async function fetchLevels(): Promise<{ levels: SudokuLevel[]; error?: string }> {
  const { data, error } = await db
    .from('sudoku_levels')
    .select('*')
    .order('size')
    .order('givens_max', { ascending: false })
  if (error) return { levels: [], error: error.message }
  return { levels: (data ?? []) as SudokuLevel[] }
}

export async function toggleLevel(id: number, isActive: boolean): Promise<Result> {
  const { error } = await db.from('sudoku_levels').update({ is_active: isActive }).eq('id', id)
  return error ? fail('toggleLevel', error) : { success: true }
}

/** 난이도 조정 — givens 범위가 곧 난이도다 */
export async function updateGivens(id: number, min: number, max: number): Promise<Result> {
  const { error } = await db
    .from('sudoku_levels')
    .update({ givens_min: min, givens_max: max })
    .eq('id', id)
  return error ? fail('updateGivens', error) : { success: true }
}

// ───────────── 생성 현황 ─────────────

/**
 * 퍼즐 테이블은 SELECT 정책이 없어 직접 못 읽는다(정답이 같은 행에 있다).
 * 정답을 빼고 요약만 주는 관리자 전용 함수로 본다.
 */
export async function fetchRange(
  from: string,
  to: string,
): Promise<{ rows: SudokuRecentRow[]; error?: string }> {
  const { data, error } = await db.rpc('sudoku_admin_range', { p_from: from, p_to: to })
  if (error) return { rows: [], error: error.message }
  return { rows: (data ?? []) as SudokuRecentRow[] }
}

export async function fetchPool(): Promise<{ rows: SudokuPoolRow[]; error?: string }> {
  const { data, error } = await db.rpc('sudoku_admin_pool')
  if (error) return { rows: [], error: error.message }
  return { rows: (data ?? []) as SudokuPoolRow[] }
}

/** 문제 한 판 — 퍼즐 테이블은 정책으로 막혀 있어 전용 함수로만 읽는다 */
export async function fetchPuzzle(
  puzzleId: number,
): Promise<{ puzzle: SudokuPuzzleDetail | null; error?: string }> {
  const { data, error } = await db.rpc('sudoku_admin_puzzle', { p_puzzle_id: puzzleId })
  if (error) return { puzzle: null, error: error.message }
  return { puzzle: (data as SudokuPuzzleDetail | null) ?? null }
}

/** 오늘자를 손으로 만든다 — pg_cron 을 켜지 않았거나 배치가 걸렀을 때 */
export async function generateToday(): Promise<{ made: number; error?: string }> {
  const { data, error } = await db.rpc('sudoku_admin_generate_daily')
  if (error) return { made: 0, error: error.message }
  return { made: (data as number) ?? 0 }
}

// ───────────── 랭킹 ─────────────

export async function fetchRankings(
  puzzleId: number,
): Promise<{ rankings: SudokuRankingRow[]; error?: string }> {
  const { data, error } = await db
    .from('sudoku_rankings')
    .select('*')
    .eq('puzzle_id', puzzleId)
    .order('elapsed_ms', { ascending: true })
    .order('id', { ascending: true })
  if (error) return { rankings: [], error: error.message }
  return { rankings: (data ?? []) as SudokuRankingRow[] }
}

export async function deleteRanking(id: number): Promise<Result> {
  const { error } = await db.from('sudoku_rankings').delete().eq('id', id)
  return error ? fail('deleteRanking', error) : { success: true }
}
