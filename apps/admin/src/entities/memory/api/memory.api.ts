import { supabase } from '@/shared/lib/supabase'
import type {
  MemoryCardImage,
  MemoryCategory,
  MemoryCategoryInsert,
  MemoryLevel,
  MemoryRanking,
} from '@/shared/types/types'

type Result = { success: boolean; error?: string }

const fail = (label: string, error: { message: string }): Result => {
  console.error(`${label} error:`, error)
  return { success: false, error: error.message }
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

export async function createCardImage(
  imageUrl: string,
  categoryId: number | null,
): Promise<Result> {
  const { error } = await supabase
    .from('memory_card_images')
    .insert({ image_url: imageUrl, category_id: categoryId })
  return error ? fail('createCardImage', error) : { success: true }
}

export async function setCardImageCategory(
  id: number,
  categoryId: number | null,
): Promise<Result> {
  const { error } = await supabase
    .from('memory_card_images')
    .update({ category_id: categoryId })
    .eq('id', id)
  return error ? fail('setCardImageCategory', error) : { success: true }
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

// ───────────── 카테고리 ─────────────

export async function fetchCategories(): Promise<{
  categories: MemoryCategory[]
  error?: string
}> {
  const { data, error } = await supabase
    .from('memory_categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true })
  if (error) return { categories: [], error: error.message }
  return { categories: data ?? [] }
}

export async function createCategory(payload: MemoryCategoryInsert): Promise<Result> {
  const { error } = await supabase.from('memory_categories').insert(payload)
  return error ? fail('createCategory', error) : { success: true }
}

export async function updateCategory(
  id: number,
  updates: Partial<MemoryCategoryInsert>,
): Promise<Result> {
  const { error } = await supabase.from('memory_categories').update(updates).eq('id', id)
  return error ? fail('updateCategory', error) : { success: true }
}

/** 지우면 속한 이미지는 미분류로 돌아간다(FK set null) */
export async function deleteCategory(id: number): Promise<Result> {
  const { error } = await supabase.from('memory_categories').delete().eq('id', id)
  return error ? fail('deleteCategory', error) : { success: true }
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

// ───────────── 난이도 ─────────────

export async function fetchLevels(): Promise<{ levels: MemoryLevel[]; error?: string }> {
  const { data, error } = await supabase
    .from('memory_levels')
    .select('*')
    .order('size', { ascending: true })
  if (error) return { levels: [], error: error.message }
  return { levels: data ?? [] }
}

export async function createLevel(size: number): Promise<Result> {
  const { error } = await supabase.from('memory_levels').insert({ size })
  if (error?.code === '23505') return { success: false, error: '이미 등록된 난이도입니다' }
  return error ? fail('createLevel', error) : { success: true }
}

export async function toggleLevel(id: number, isActive: boolean): Promise<Result> {
  const { error } = await supabase.from('memory_levels').update({ is_active: isActive }).eq('id', id)
  return error ? fail('toggleLevel', error) : { success: true }
}

/** 난이도를 지우면 그 난이도의 랭킹도 함께 사라진다(FK cascade) */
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
