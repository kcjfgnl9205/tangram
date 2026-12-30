/**
 * R2 업로드 — Supabase Edge Function `upload-to-r2` 에 base64 로 올린다.
 * 서비스·어드민이 같은 함수를 쓰므로 여기 한 벌만 둔다.
 *
 * 환경값(URL·키)은 **인자로 받는다**. 패키지가 앱의 `import.meta.env` 를 알면
 * 앱마다 빌드 설정이 달라질 때 조용히 어긋난다.
 */
export interface UploadInput {
  supabaseUrl: string
  publishableKey: string
  /** 로그인한 사용자의 토큰 — 함수가 이것으로 관리자인지 확인한다 */
  accessToken?: string
  blob: Blob
  /** 버킷 안 경로 — 예: `pentomino/thumbnail/abc.png` */
  fileName: string
  contentType: string
}

export interface UploadResult {
  fileName?: string
  [key: string]: unknown
}

/**
 * Blob → base64.
 * `String.fromCharCode(...bytes)` 로 한 번에 펼치면 바이트 수가 많을 때 호출 스택이 터진다.
 * 썸네일이 조금만 커져도 걸리는 지점이라 잘라서 돌린다.
 */
async function toBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const CHUNK = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(binary)
}

export async function uploadToR2({
  supabaseUrl,
  publishableKey,
  accessToken,
  blob,
  fileName,
  contentType,
}: UploadInput): Promise<UploadResult> {
  const res = await fetch(`${supabaseUrl}/functions/v1/upload-to-r2`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: publishableKey,
      Authorization: `Bearer ${accessToken ?? publishableKey}`,
    },
    body: JSON.stringify({ fileName, contentType, fileBody: await toBase64(blob) }),
  })

  if (!res.ok) throw new Error(`R2 업로드 실패 (${res.status})`)

  return (await res.json()) as UploadResult
}
