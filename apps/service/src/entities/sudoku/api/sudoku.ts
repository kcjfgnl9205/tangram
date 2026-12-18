import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '@/shared/lib/supabase/supabaseClient'
import type { SudokuSymbolSet } from '../lib/symbols'

/**
 * 생성된 DB 타입에 아직 스도쿠 테이블·RPC 가 없다.
 * 마이그레이션 `20261218000000_create_sudoku` 를 적용하고 `pnpm gen:types` 를
 * 돌리면 이 우회를 지우고 `supabase` 를 그대로 쓸 수 있다.
 * (순서 기억 게임에서 쓴 것과 같은 우회다 — `entities/sequence/api`)
 */
const db = supabase as unknown as SupabaseClient

export type SudokuMode = 'daily' | 'practice'
export type SudokuDifficulty = 'easy' | 'normal' | 'hard'

export interface SudokuLevel {
  id: number
  size: number
  difficulty: SudokuDifficulty
  box_rows: number
  box_cols: number
  givens_min: number
  givens_max: number
  symbol_set: SudokuSymbolSet
  is_active: boolean
  created_at: string
}

export interface SudokuRanking {
  id: number
  puzzle_id: number
  nickname: string
  elapsed_ms: number
  created_at: string
}

export interface SudokuStartResult {
  sessionId: string
  puzzleId: number
  /** size*size 길이, 빈 칸은 '.' */
  givens: string
  /** 오늘의 문제의 날짜. 연습이면 null, 배치가 걸러 옛 문제가 나왔으면 그 날짜 */
  puzzleDate: string | null
}

export interface SudokuFinishResult {
  correct: boolean
  /** 서버가 잰 걸린 시간 — 맞았을 때만 */
  elapsedMs: number
  hintsUsed: number
  /** 10위 안이면 순위. 연습이거나 힌트를 썼으면 null */
  rank: number | null
}

/** 노출 중인 단계 — 쉬운 것부터 */
export const fetchSudokuLevels = async (): Promise<SudokuLevel[]> => {
  const { data, error } = await db
    .from('sudoku_levels')
    .select('*')
    .eq('is_active', true)
    .order('size', { ascending: true })
    .order('givens_max', { ascending: false })
  if (error) throw new Error(`단계 목록 조회 실패: ${error.message}`)
  return (data ?? []) as SudokuLevel[]
}

/** 한 퍼즐의 Top 10 — 랭킹은 단계가 아니라 **퍼즐**에 묶인다 */
export const fetchSudokuRankings = async (puzzleId: number): Promise<SudokuRanking[]> => {
  const { data, error } = await db
    .from('sudoku_rankings')
    .select('*')
    .eq('puzzle_id', puzzleId)
    .order('elapsed_ms', { ascending: true })
    .order('id', { ascending: true })
    .limit(10)
  if (error) throw new Error(`랭킹 조회 실패: ${error.message}`)
  return (data ?? []) as SudokuRanking[]
}

/**
 * 퍼즐을 받아 세션을 연다. 시계는 아직 돌지 않는다 — 첫 입력에 `beginSudokuSession`.
 * puzzleId 를 주면 연습에서 같은 문제를 다시 받는다.
 */
export const startSudokuSession = async (
  levelId: number,
  mode: SudokuMode,
  puzzleId: number | null = null,
): Promise<SudokuStartResult> => {
  const { data, error } = await db.rpc('sudoku_start', {
    p_level_id: levelId,
    p_mode: mode,
    p_puzzle_id: puzzleId,
  })
  if (error || !data) throw new Error(error?.message ?? 'sudoku_start failed')
  return data as SudokuStartResult
}

/** 처음 칸을 고르거나 답을 넣는 순간 서버 시계를 켠다 — 세션당 한 번만 먹는다 */
export const beginSudokuSession = async (sessionId: string): Promise<void> => {
  const { error } = await db.rpc('sudoku_begin', { p_session_id: sessionId })
  if (error) throw new Error(error.message)
}

/**
 * 그 칸의 정답을 받는다. 한 번이라도 쓰면 랭킹에 등록되지 않는다.
 * 칸 번호는 화면이 0부터, 서버가 1부터 센다 — 변환은 여기서만 한다.
 */
export const requestSudokuHint = async (sessionId: string, index: number): Promise<number> => {
  const { data, error } = await db.rpc('sudoku_hint', {
    p_session_id: sessionId,
    p_index: index + 1,
  })
  if (error || data == null) throw new Error(error?.message ?? 'sudoku_hint failed')
  return data as number
}

/**
 * 다 채웠을 때 — 맞았는지만 서버가 알려 준다.
 *
 * 틀린 칸이 어디인지는 **일부러 받지 않는다.** 응답에 담기면 개발자 도구로 보든
 * 화면에 칠하든 답을 캐낼 수 있다(`sudoku_finish` 도 돌려주지 않는다).
 */
export const finishSudokuSession = async (
  sessionId: string,
  grid: string,
): Promise<SudokuFinishResult> => {
  const { data, error } = await db.rpc('sudoku_finish', {
    p_session_id: sessionId,
    p_grid: grid,
  })
  if (error || !data) throw new Error(error?.message ?? 'sudoku_finish failed')

  const raw = data as {
    correct: boolean
    elapsedMs?: number
    hintsUsed?: number
    rank?: number | null
  }

  return {
    correct: raw.correct,
    elapsedMs: raw.elapsedMs ?? 0,
    hintsUsed: raw.hintsUsed ?? 0,
    rank: raw.rank ?? null,
  }
}

/** 닉네임으로 랭킹 등록 — 등록된 순위를 돌려준다 */
export const submitSudokuScore = async (sessionId: string, nickname: string): Promise<number> => {
  const { data, error } = await db.rpc('sudoku_submit', {
    p_session_id: sessionId,
    p_nickname: nickname,
  })
  if (error || data == null) throw new Error(error?.message ?? 'sudoku_submit failed')
  return data as number
}

/** 인쇄용 묶음 — 정답이 함께 오므로 서버가 한 번에 8문제로 막는다 */
export const fetchSudokuSheet = async (
  levelId: number,
  count: number,
): Promise<{ givens: string; solution: string }[]> => {
  const { data, error } = await db.rpc('sudoku_sheet', { p_level_id: levelId, p_count: count })
  if (error) throw new Error(error.message)
  return (data ?? []) as { givens: string; solution: string }[]
}

/** 1:23.4 또는 23.4 — 다른 게임의 랭킹 표와 같은 꼴 */
export const formatElapsed = (ms: number): string => {
  const sec = ms / 1000
  const m = Math.floor(sec / 60)
  const s = (sec % 60).toFixed(1)
  return m > 0 ? `${m}:${s.padStart(4, '0')}` : s
}

export interface SudokuDailyInfo {
  puzzleId: number
  puzzleDate: string
}

/**
 * 오늘의 문제가 무엇인지만 본다 — 세션을 열지 않으므로 타이머가 돌지 않는다.
 * 시작 전에도 랭킹을 볼 수 있어야 해서 따로 둔다. 아직 하나도 없으면 null.
 */
export const fetchSudokuDailyInfo = async (levelId: number): Promise<SudokuDailyInfo | null> => {
  const { data, error } = await db.rpc('sudoku_daily_info', { p_level_id: levelId })
  if (error) throw new Error(error.message)
  return (data as SudokuDailyInfo | null) ?? null
}
