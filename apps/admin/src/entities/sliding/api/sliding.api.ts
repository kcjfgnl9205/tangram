import { supabase } from '@/shared/lib/supabase'
import { slidingFrom, type SlidingDaily } from '@/shared/lib/slidingPending'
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
  /** 받아 온 곳 — 직접 올렸으면 비운다 */
  source?: string
  sourceId?: string
  sourceUrl?: string
  author?: string
}

export async function createImage(input: NewSlidingImage): Promise<Result> {
  const { error } = await slidingFrom('sliding_images').insert({
    image_url: input.imageUrl,
    thumbnail_url: input.thumbnailUrl,
    source: input.source ?? null,
    source_id: input.sourceId ?? null,
    source_url: input.sourceUrl ?? null,
    author: input.author ?? null,
  })
  return error ? fail('createImage', error) : { success: true }
}

export async function toggleImage(id: number, isActive: boolean): Promise<Result> {
  const { error } = await slidingFrom('sliding_images').update({ is_active: isActive }).eq('id', id)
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
  const { error } = await slidingFrom('sliding_levels').update({ is_active: isActive }).eq('id', id)
  return error ? fail('toggleLevel', error) : { success: true }
}

export async function deleteLevel(id: number): Promise<Result> {
  const { error } = await slidingFrom('sliding_levels').delete().eq('id', id)
  return error ? fail('deleteLevel', error) : { success: true }
}

// ───────────── 랭킹 ─────────────

export async function fetchRankings(
  imageId: number,
  levelId: number,
): Promise<{ rankings: SlidingRanking[]; error?: string }> {
  const { data, error } = await slidingFrom('sliding_rankings')
    .select('*')
    .eq('image_id', imageId)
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

/** 한 그림·단계의 랭킹을 통째로 비운다 */
export async function clearRankings(imageId: number, levelId: number): Promise<Result> {
  const { error } = await slidingFrom('sliding_rankings')
    .delete()
    .eq('image_id', imageId)
    .eq('level_id', levelId)
  return error ? fail('clearRankings', error) : { success: true }
}

// ───────────── 달력 ─────────────

/** 한 달치 — 앞뒤로 넉넉히 받아 월 이동이 매끄럽게 */
export async function fetchDaily(
  from: string,
  to: string,
): Promise<{ daily: SlidingDaily[]; error?: string }> {
  const { data, error } = await slidingFrom('sliding_daily')
    .select('*')
    .gte('puzzle_date', from)
    .lte('puzzle_date', to)
    .order('puzzle_date', { ascending: true })
  if (error) return { daily: [], error: error.message }
  return { daily: data ?? [] }
}

export async function setDaily(date: string, imageId: number): Promise<Result> {
  const { error } = await slidingFrom('sliding_daily').upsert(
    { puzzle_date: date, image_id: imageId },
    { onConflict: 'puzzle_date' },
  )
  return error ? fail('setDaily', error) : { success: true }
}

export async function clearDaily(date: string): Promise<Result> {
  const { error } = await slidingFrom('sliding_daily').delete().eq('puzzle_date', date)
  return error ? fail('clearDaily', error) : { success: true }
}

// ───────────── Pixabay ─────────────
//
// API 키는 Edge Function 안에만 있다. 여기서는 키를 모른다(rules/80).

export interface PixabayHit {
  id: string
  preview: string
  large: string
  width: number
  height: number
  author: string
  pageUrl: string
}

export async function searchPixabay(
  query: string,
  page = 1,
): Promise<{ hits: PixabayHit[]; total: number; error?: string }> {
  const { data, error } = await supabase.functions.invoke('pixabay', {
    body: { action: 'search', query, page },
  })
  if (error) return { hits: [], total: 0, error: error.message }
  const body = data as { hits?: PixabayHit[]; total?: number; error?: string }
  if (body.error) return { hits: [], total: 0, error: body.error }
  return { hits: body.hits ?? [], total: body.total ?? 0 }
}

/**
 * 원본을 File 로 받아 온다. Edge Function 을 거치는 건 키를 숨기기 위해서이기도 하고,
 * Pixabay CDN 을 브라우저가 직접 불러 canvas 에 올리면 CORS 로 오염돼 toBlob 이
 * 막히기 때문이기도 하다.
 */
export async function fetchPixabayFile(hit: PixabayHit): Promise<File> {
  const { data, error } = await supabase.functions.invoke('pixabay', {
    body: { action: 'fetch', url: hit.large },
  })
  if (error) throw new Error(error.message)
  const body = data as { dataUrl?: string; contentType?: string; error?: string }
  if (body.error || !body.dataUrl) throw new Error(body.error ?? '이미지를 받지 못했습니다')

  const blob = await (await fetch(body.dataUrl)).blob()
  const ext = (body.contentType ?? 'image/jpeg').split('/')[1] ?? 'jpg'
  return new File([blob], `pixabay-${hit.id}.${ext}`, { type: blob.type })
}
