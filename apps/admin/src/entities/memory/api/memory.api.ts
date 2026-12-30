import { supabase } from '@/shared/lib/supabase'
import type {
  MemoryCardImage,
  MemoryLevel,
  MemoryRanking,
  MemoryTheme,
  MemoryThemeNames,
} from '@/shared/types/types'

type Result = { success: boolean; error?: string }

const fail = (label: string, error: { message: string }): Result => {
  console.error(`${label} error:`, error)
  return { success: false, error: error.message }
}

// ───────────── 테마 ─────────────

export async function fetchThemes(): Promise<{ themes: MemoryTheme[]; error?: string }> {
  const { data, error } = await supabase
    .from('memory_themes')
    .select('*')
    .order('id', { ascending: true })
  if (error) return { themes: [], error: error.message }
  return { themes: data ?? [] }
}

export async function createTheme(names: MemoryThemeNames): Promise<Result> {
  const { error } = await supabase.from('memory_themes').insert(names)
  return error ? fail('createTheme', error) : { success: true }
}

export async function updateTheme(
  id: number,
  values: Partial<MemoryThemeNames & Pick<MemoryTheme, 'back_image_url' | 'is_active'>>,
): Promise<Result> {
  const { error } = await supabase.from('memory_themes').update(values).eq('id', id)
  return error ? fail('updateTheme', error) : { success: true }
}

/** 테마를 지워도 이미지는 남아 '테마 없음' 으로 돌아간다(FK set null) */
export async function deleteTheme(id: number): Promise<Result> {
  const { error } = await supabase.from('memory_themes').delete().eq('id', id)
  return error ? fail('deleteTheme', error) : { success: true }
}

// ───────────── 카드 앞면 이미지 ─────────────

export async function fetchCardImages(): Promise<{ images: MemoryCardImage[]; error?: string }> {
  const { data, error } = await supabase
    .from('memory_card_images')
    .select('*')
    .is('deleted_at', null)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true })
  if (error) return { images: [], error: error.message }
  return { images: data ?? [] }
}

export async function createCardImage(imageUrl: string, themeId: number | null): Promise<Result> {
  const { error } = await supabase
    .from('memory_card_images')
    .insert({ image_url: imageUrl, theme_id: themeId })
  return error ? fail('createCardImage', error) : { success: true }
}

export async function moveCardImages(ids: number[], themeId: number | null): Promise<Result> {
  const { error } = await supabase
    .from('memory_card_images')
    .update({ theme_id: themeId })
    .in('id', ids)
  return error ? fail('moveCardImages', error) : { success: true }
}

export async function toggleCardImage(id: number, isActive: boolean): Promise<Result> {
  const { error } = await supabase
    .from('memory_card_images')
    .update({ is_active: isActive })
    .eq('id', id)
  return error ? fail('toggleCardImage', error) : { success: true }
}

/** 소프트 삭제 — 이미지 파일(R2)은 남겨 둔다 */
export async function deleteCardImage(id: number): Promise<Result> {
  const { error } = await supabase
    .from('memory_card_images')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
  return error ? fail('deleteCardImage', error) : { success: true }
}

// ───────────── 뒷면 이미지 (설정, 항상 1행) ─────────────

export async function fetchBackImage(): Promise<{ url: string | null; error?: string }> {
  const { data, error } = await supabase
    .from('memory_settings')
    .select('back_image_url')
    .eq('id', 1)
    .maybeSingle()
  if (error) return { url: null, error: error.message }
  return { url: data?.back_image_url ?? null }
}

export async function updateBackImage(url: string | null): Promise<Result> {
  const { error } = await supabase
    .from('memory_settings')
    .update({ back_image_url: url, updated_at: new Date().toISOString() })
    .eq('id', 1)
  return error ? fail('updateBackImage', error) : { success: true }
}

// ───────────── 판 크기 (n×m) ─────────────

export async function fetchLevels(): Promise<{ levels: MemoryLevel[]; error?: string }> {
  const { data, error } = await supabase
    .from('memory_levels')
    .select('*')
    .order('row_count', { ascending: true })
    .order('col_count', { ascending: true })
  if (error) return { levels: [], error: error.message }
  return { levels: data ?? [] }
}

export async function createLevel(rowCount: number, colCount: number): Promise<Result> {
  const { error } = await supabase
    .from('memory_levels')
    .insert({ row_count: rowCount, col_count: colCount })
  if (error?.code === '23505') return { success: false, error: '이미 등록된 판 크기입니다' }
  // CHECK 위반 — 칸 수가 홀수이거나 범위를 벗어났다
  if (error?.code === '23514') {
    return { success: false, error: '가로·세로는 2~10 이고, 전체 칸 수는 짝수여야 합니다' }
  }
  return error ? fail('createLevel', error) : { success: true }
}

export async function toggleLevel(id: number, isActive: boolean): Promise<Result> {
  const { error } = await supabase
    .from('memory_levels')
    .update({ is_active: isActive })
    .eq('id', id)
  return error ? fail('toggleLevel', error) : { success: true }
}

/** 판을 지우면 그 판의 랭킹도 함께 사라진다(FK cascade) */
export async function deleteLevel(id: number): Promise<Result> {
  const { error } = await supabase.from('memory_levels').delete().eq('id', id)
  return error ? fail('deleteLevel', error) : { success: true }
}

// ───────────── 랭킹 ─────────────

export async function fetchRankings(
  levelId: number,
): Promise<{ rankings: MemoryRanking[]; error?: string }> {
  const { data, error } = await supabase
    .from('memory_rankings')
    .select('*')
    .eq('level_id', levelId)
    .order('elapsed_ms', { ascending: true })
    .order('moves', { ascending: true })
    .order('id', { ascending: true })
    .limit(10)
  if (error) return { rankings: [], error: error.message }
  return { rankings: data ?? [] }
}

export async function deleteRanking(id: number): Promise<Result> {
  const { error } = await supabase.from('memory_rankings').delete().eq('id', id)
  return error ? fail('deleteRanking', error) : { success: true }
}

export async function clearRankings(levelId: number): Promise<Result> {
  const { error } = await supabase.from('memory_rankings').delete().eq('level_id', levelId)
  return error ? fail('clearRankings', error) : { success: true }
}
