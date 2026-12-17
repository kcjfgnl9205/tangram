import { slidingFrom } from '@/shared/lib/slidingPending'
import type { SlidingImage, SlidingLevel, SlidingRanking } from '@/shared/types/types'

type Result = { success: boolean; error?: string }

const fail = (label: string, error: { message: string }): Result => {
  console.error(`${label} error:`, error)
  return { success: false, error: error.message }
}

// ───────────── 그림 ─────────────

export async function fetchImages(): Promise<{ images: SlidingImage[]; error?: string }> {
  const { data, error } = await slidingFrom('sliding_images')
    .select('*')
    .is('deleted_at', null)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true })
  if (error) return { images: [], error: error.message }
  return { images: data ?? [] }
}

export interface NewSlidingImage {
  imageUrl: string
  thumbnailUrl: string
}

export async function createImage(input: NewSlidingImage): Promise<Result> {
  const { error } = await slidingFrom('sliding_images').insert({
    image_url: input.imageUrl,
    thumbnail_url: input.thumbnailUrl,
  })
  return error ? fail('createImage', error) : { success: true }
}

export async function toggleImage(id: number, isActive: boolean): Promise<Result> {
  const { error } = await slidingFrom('sliding_images')
    .update({ is_active: isActive })
    .eq('id', id)
  return error ? fail('toggleImage', error) : { success: true }
}

/** 소프트 삭제 — 이미지 파일(R2)은 남겨 둔다 */
export async function deleteImage(id: number): Promise<Result> {
  const { error } = await slidingFrom('sliding_images')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
  return error ? fail('deleteImage', error) : { success: true }
}

// ───────────── 단계 ─────────────

export async function fetchLevels(): Promise<{ levels: SlidingLevel[]; error?: string }> {
  const { data, error } = await slidingFrom('sliding_levels')
    .select('*')
    .order('size', { ascending: true })
  if (error) return { levels: [], error: error.message }
  return { levels: data ?? [] }
}

export async function createLevel(size: number): Promise<Result> {
  const { error } = await slidingFrom('sliding_levels').insert({ size })
  return error ? fail('createLevel', error) : { success: true }
}

export async function toggleLevel(id: number, isActive: boolean): Promise<Result> {
  const { error } = await slidingFrom('sliding_levels')
    .update({ is_active: isActive })
    .eq('id', id)
  return error ? fail('toggleLevel', error) : { success: true }
}

export async function deleteLevel(id: number): Promise<Result> {
  const { error } = await slidingFrom('sliding_levels').delete().eq('id', id)
  return error ? fail('deleteLevel', error) : { success: true }
}

// ───────────── 랭킹 ─────────────

export async function fetchRankings(
  levelId: number,
): Promise<{ rankings: SlidingRanking[]; error?: string }> {
  const { data, error } = await slidingFrom('sliding_rankings')
    .select('*')
    .eq('level_id', levelId)
    .order('elapsed_ms', { ascending: true })
    .order('moves', { ascending: true })
    .order('id', { ascending: true })
  if (error) return { rankings: [], error: error.message }
  return { rankings: data ?? [] }
}

export async function deleteRanking(id: number): Promise<Result> {
  const { error } = await slidingFrom('sliding_rankings').delete().eq('id', id)
  return error ? fail('deleteRanking', error) : { success: true }
}

/** 한 단계의 랭킹을 통째로 비운다 */
export async function clearRankings(levelId: number): Promise<Result> {
  const { error } = await slidingFrom('sliding_rankings').delete().eq('level_id', levelId)
  return error ? fail('clearRankings', error) : { success: true }
}
