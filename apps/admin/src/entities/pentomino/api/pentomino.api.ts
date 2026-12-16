import { supabase } from '@/shared/lib/supabase'
import type { Pentomino, PentominoInsert, PentominoUpdate } from '@/shared/types/types'

export interface PentominoListFilter {
  /** undefined = 전체. true/false 는 서비스의 '추천 도안'/'모두의 도안' 탭과 같은 기준 */
  official?: boolean
  /** key(추천 도안) 또는 title(작성자 원문) 부분 일치 */
  search?: string
}

/**
 * 펜토미노 목록 조회 (삭제되지 않은 것만)
 */
export const fetchPentominoList = async (
  page: number = 1,
  limit: number = 12,
  filter: PentominoListFilter = {},
): Promise<{ list: Pentomino[]; totalCount: number }> => {
  const from = (page - 1) * limit
  const to = from + limit - 1

  let query = supabase.from('pentominos').select('*', { count: 'exact' }).is('deleted_at', null)

  if (filter.official !== undefined) query = query.eq('is_official', filter.official)

  // PostgREST or() 문법을 깨는 문자(, ( ))와 와일드카드(% _ *)는 검색어에서 뺀다
  const search = filter.search?.replace(/[,()%_*\\]/g, '').trim()
  if (search) query = query.or(`key.ilike.%${search}%,title.ilike.%${search}%`)

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) throw new Error(`펜토미노 목록 조회 실패: ${error.message}`)

  return { list: (data ?? []) as Pentomino[], totalCount: count ?? 0 }
}

export async function fetchPentominos(
  page: number = 1,
  limit: number = 12,
  filter: PentominoListFilter = {},
): Promise<{ pentominos: Pentomino[]; total: number; error?: string }> {
  try {
    const { list, totalCount } = await fetchPentominoList(page, limit, filter)
    return { pentominos: list, total: totalCount }
  } catch (err) {
    console.error('fetchPentominos error:', err)
    return { pentominos: [], total: 0, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}

/**
 * 펜토미노 상세 조회
 */
export async function fetchPentominoById(
  id: number,
): Promise<{ pentomino: Pentomino | null; error?: string }> {
  try {
    const { data, error } = await supabase.from('pentominos').select('*').eq('id', id).single()

    if (error) {
      // PGRST116 = 행 없음. 에러가 아니라 '없음'으로 다룬다
      if (error.code === 'PGRST116') return { pentomino: null }
      console.error('Failed to fetch pentomino:', error)
      return { pentomino: null, error: error.message }
    }

    return { pentomino: data as Pentomino }
  } catch (err) {
    console.error('fetchPentominoById error:', err)
    return { pentomino: null, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}

/**
 * 펜토미노 생성 — user_id 는 로그인한 운영자로 자동 설정한다
 */
export async function createPentomino(
  data: Omit<PentominoInsert, 'user_id'>,
): Promise<{ pentomino: Pentomino | null; error?: string }> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) return { pentomino: null, error: 'User not authenticated' }

    const { data: pentomino, error } = await supabase
      .from('pentominos')
      .insert([{ ...data, user_id: user.id }])
      .select()
      .single()

    if (error) {
      console.error('Failed to create pentomino:', error)
      return { pentomino: null, error: error.message }
    }

    return { pentomino: pentomino as Pentomino }
  } catch (err) {
    console.error('createPentomino error:', err)
    return { pentomino: null, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}

/**
 * 펜토미노 업데이트
 */
export async function updatePentomino(
  id: number,
  updates: PentominoUpdate,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('pentominos').update(updates).eq('id', id)

    if (error) {
      console.error('Failed to update pentomino:', error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (err) {
    console.error('updatePentomino error:', err)
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}

/**
 * 펜토미노 삭제 (소프트 삭제)
 * 1) R2 에서 파일 삭제 — 실패해도 DB 는 계속 진행한다(고아 파일이 남는 편이 낫다)
 * 2) deleted_at 업데이트
 */
export async function deletePentomino(id: number): Promise<{ success: boolean; error?: string }> {
  try {
    const { pentomino, error: fetchError } = await fetchPentominoById(id)

    if (fetchError || !pentomino) {
      return { success: false, error: fetchError || 'Pentomino not found' }
    }

    const fileNames = [pentomino.json_url, pentomino.thumbnail_url]
      .map((url) => url?.match(/\/([^/]+)$/)?.[1])
      .filter((name): name is string => Boolean(name))

    if (fileNames.length > 0) {
      const { error: deleteError } = await supabase.functions.invoke('delete-from-r2', {
        body: { fileNames },
      })
      if (deleteError) console.warn('Failed to delete files from R2:', deleteError)
    }

    const { error: updateError } = await supabase
      .from('pentominos')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)

    if (updateError) {
      console.error('Failed to soft delete pentomino:', updateError)
      return { success: false, error: updateError.message }
    }

    return { success: true }
  } catch (err) {
    console.error('deletePentomino error:', err)
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}
