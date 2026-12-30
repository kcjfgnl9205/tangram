/**
 * 관리자가 보낸 요청인지 확인한다. 통과하면 null, 아니면 그대로 돌려줄 오류 응답을 준다.
 *
 * `verify_jwt` 는 이 프로젝트의 토큰인지만 본다 — 공개 키도, 일반 회원의 토큰도 통과한다.
 * 파일을 쓰고 지우는 함수는 누가 보냈는지까지 봐야 한다.
 */
export async function requireAdmin(
  req: Request,
  corsHeaders: Record<string, string>,
): Promise<Response | null> {
  const deny = (status: number, error: string) =>
    new Response(JSON.stringify({ error }), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  const authorization = req.headers.get('Authorization')
  if (!authorization) return deny(401, 'unauthorized')

  const url = Deno.env.get('SUPABASE_URL')
  // 화면이 쓰는 키를 그대로 쓴다. 키는 프로젝트를 가리킬 뿐이고, 권한은 위 토큰이 정한다
  const apikey = req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !apikey) return deny(500, 'missing supabase configuration')

  const headers = { Authorization: authorization, apikey, 'Content-Type': 'application/json' }

  try {
    // is_admin 은 넘겨받은 uid 를 그대로 믿으므로, uid 는 반드시 인증 서버가 확인한 값을 쓴다
    const userRes = await fetch(`${url}/auth/v1/user`, { headers })
    if (!userRes.ok) return deny(401, 'unauthorized')
    const { id } = await userRes.json()
    if (!id) return deny(401, 'unauthorized')

    const adminRes = await fetch(`${url}/rest/v1/rpc/is_admin`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ uid: id }),
    })
    if (!adminRes.ok || (await adminRes.json()) !== true) return deny(403, 'forbidden')
    return null
  } catch (error) {
    console.error('requireAdmin error:', error)
    return deny(500, 'authorization check failed')
  }
}
