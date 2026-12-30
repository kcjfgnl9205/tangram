import { uploadToR2 } from '@tangram/shared/storage'
import { getAccessToken } from './supabase'

/** 업로드 구현은 `@tangram/shared/storage` 한 곳에 있다 (서비스도 같은 걸 쓴다) */
export async function uploadViaSupabase(fileBlob: Blob, fileName: string, contentType: string) {
  return uploadToR2({
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
    publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    accessToken: await getAccessToken(),
    blob: fileBlob,
    fileName,
    contentType,
  })
}
