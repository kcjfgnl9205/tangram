import { createClient } from '@supabase/supabase-js'
import type { Database } from '@tangram/shared'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials in .env file')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseKey)

/** 파일 업로드 함수는 관리자만 부를 수 있어 로그인 토큰을 함께 보낸다 */
export async function getAccessToken(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('로그인이 만료되었습니다. 다시 로그인해 주세요')
  return data.session.access_token
}

// DB 스키마 타입은 `pnpm gen:types` 가 생성하는 @tangram/shared 가 단일 출처다.
// 예전에는 이 파일이 손으로 쓴 Database 타입을 따로 들고 있었고, 실제 스키마와 어긋나 있었다
// (tangrams.id 가 string, contacts.status 가 string, profiles 누락 등).
export type { Database }
