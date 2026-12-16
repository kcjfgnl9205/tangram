import { supabase } from '@/shared/lib/supabase/supabaseClient'
import type { PentominoDesign } from '@tangram/shared/pentomino'
import type { Locale, Pentomino, PentominoPieceCounts } from '@/shared/types'
import { getResourceUrl } from '@/shared/lib'

export interface PentominoListFilter {
  /** true = 운영자가 올린 추천 도안, false = 사용자 작품 */
  official?: boolean
  /** 1~5. 세 단계(쉬움 1~2 / 보통 3 / 어려움 4~5)로 묶어 넘긴다 */
  difficulty?: [number, number]
}

/** 목록 (useInfiniteScroll 형식) */
export const fetchPentominoList = async (
  page = 1,
  limit = 20,
  filter: PentominoListFilter = {},
): Promise<{ list: Pentomino[]; totalCount: number }> => {
  const from = (page - 1) * limit
  const to = from + limit - 1

  let query = supabase.from('pentominos').select('*', { count: 'exact' }).is('deleted_at', null)

  if (filter.official !== undefined) query = query.eq('is_official', filter.official)
  if (filter.difficulty) {
    const [min, max] = filter.difficulty
    query = query.gte('difficulty', min).lte('difficulty', max)
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) throw new Error(`펜토미노 목록 조회 실패: ${error.message}`)

  return { list: (data ?? []) as unknown as Pentomino[], totalCount: count ?? 0 }
}

/** 탭별 개수 — 두 탭 모두 개수를 항상 보여주려고 따로 센다 */
export const fetchPentominoCounts = async (
  filter: Omit<PentominoListFilter, 'official'> = {},
): Promise<{ official: number; community: number }> => {
  const countFor = async (official: boolean) => {
    let query = supabase
      .from('pentominos')
      .select('id', { count: 'exact', head: true })
      .is('deleted_at', null)
      .eq('is_official', official)

    if (filter.difficulty) {
      const [min, max] = filter.difficulty
      query = query.gte('difficulty', min).lte('difficulty', max)
    }

    const { count, error } = await query
    if (error) throw new Error(`펜토미노 개수 조회 실패: ${error.message}`)
    return count ?? 0
  }

  const [official, community] = await Promise.all([countFor(true), countFor(false)])
  return { official, community }
}

export const fetchPentominoDetail = async (id: number) => {
  const { data, error } = await supabase
    .from('pentominos')
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (error) throw new Error(`펜토미노 상세 조회 실패: ${error.message}`)
  return data as unknown as Pentomino
}

/** 도안 본문 — 어드민의 `buildDesign()` 이 올린 JSON 그대로다 */
export const fetchPentominoDesign = async (jsonUrl: string): Promise<PentominoDesign> => {
  const res = await fetch(getResourceUrl(jsonUrl))
  if (!res.ok) throw new Error(`펜토미노 도안 조회 실패 (${res.status})`)
  return (await res.json()) as PentominoDesign
}

// 조회수 증가 — 같은 브라우저에서 하루 1회만 센다 (칠교와 같은 규칙)
const VIEW_THROTTLE_MS = 24 * 60 * 60 * 1000
/** 다운로드는 다시 받는 일이 흔하다 — 칠교와 같이 1시간만 막는다 */
const DOWNLOAD_THROTTLE_MS = 60 * 60 * 1000

/**
 * 생성된 DB 타입에 아직 이 RPC 가 없다.
 * 마이그레이션 `20261216000001_add_pentomino_counters` 를 적용하고 `pnpm gen:types` 를
 * 돌리면 이 우회를 지우고 `supabase.rpc(...)` 를 그대로 쓸 수 있다.
 */
type UntypedRpc = (
  name: string,
  params: Record<string, unknown>,
) => PromiseLike<{ error: unknown }>
// rpc 는 내부에서 this.rest 를 쓰는 메서드라 꺼내 쓰려면 bind 해야 한다
const callRpc = supabase.rpc.bind(supabase) as unknown as UntypedRpc

export const incrementPentominoView = async (pentominoId: number) => {
  try {
    const storageKey = `pentomino_view_${pentominoId}_at`
    const lastViewedAt = Number(localStorage.getItem(storageKey) ?? 0)
    const now = Date.now()
    if (now - lastViewedAt < VIEW_THROTTLE_MS) return

    const { error } = await callRpc('increment_pentomino_view', {
      p_pentomino_id: pentominoId,
    })
    if (error) throw error

    localStorage.setItem(storageKey, String(now))
  } catch (e) {
    // 조회수는 보조 정보다 — 실패해도 게임을 막지 않는다
    console.warn('조회수 증가 실패:', e)
  }
}

export interface PentominoCreatePayload {
  /** 사용자 도안은 작성자가 쓴 원문 제목을 그대로 쓴다 */
  title: string
  title_lang: Locale
  difficulty: number
  pieces: PentominoPieceCounts
  json_url: string
  thumbnail_url: string
}

/**
 * 사용자 도안 생성 — 로그인 사용자는 user_id 매핑, 익명은 NULL.
 * key(번역 키)는 비우고 is_official 은 false 다. 둘 다 운영자만 바꿀 수 있고
 * DB 트리거(`guard_pentomino_official_columns`)가 그걸 강제한다.
 */
export const createPentomino = async (payload: PentominoCreatePayload) => {
  const user = (await supabase.auth.getUser()).data.user

  const { data, error } = await supabase
    .from('pentominos')
    .insert({
      key: null,
      title: payload.title,
      title_lang: payload.title_lang,
      is_official: false,
      json_url: payload.json_url,
      thumbnail_url: payload.thumbnail_url,
      difficulty: payload.difficulty,
      show_answer_preview: true,
      pieces: payload.pieces,
      user_id: user?.id ?? null,
    })
    .select()

  if (!data || error) throw new Error(`펜토미노 생성 실패: ${error?.message}`)

  return data[0] as unknown as Pentomino
}

export const incrementPentominoDownload = async (pentominoId: number) => {
  try {
    const storageKey = `pentomino_download_${pentominoId}_at`
    const lastAt = Number(localStorage.getItem(storageKey) ?? 0)
    const now = Date.now()
    if (now - lastAt < DOWNLOAD_THROTTLE_MS) return

    const { error } = await callRpc('increment_pentomino_download', {
      p_pentomino_id: pentominoId,
    })
    if (error) throw error

    localStorage.setItem(storageKey, String(now))
  } catch (e) {
    // 다운로드 수는 보조 정보다 — 실패해도 PDF 는 이미 받아졌다
    console.warn('다운로드 수 증가 실패:', e)
  }
}
