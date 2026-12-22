// supabase functions deploy pixabay
//
// Pixabay 중계. 두 가지만 한다.
//
//   1) 검색 — API 키를 어드민 번들에 넣으면 누구나 꺼내 쓸 수 있어 서버가 대신 부른다
//   2) 원본 바이트 전달 — 브라우저가 Pixabay CDN 을 직접 불러 canvas 에 올리면
//      CORS 로 오염돼 toBlob 이 막힌다. 여기서 받아 넘기면 같은 오리진이 된다
//
// 자르기·업로드는 **하지 않는다.** 어드민에 이미 도는 canvas 코드가 있고, 여기서
// 하려면 Deno 용 이미지 라이브러리가 새로 필요하다.
//
// 약관(https://pixabay.com/api/docs/): 영구 핫링크 금지 — 받아서 호스팅한다.
// 응답은 24시간 캐시한다. 자동 배치는 만들지 않는다 — 사람이 눌러야 가져온다.
// @ts-nocheck
import { serve } from "https://deno.land/std@0.177.0/http/server.ts"

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  })

/** 검색 응답을 24시간 들고 있는다 — 약관이 요구하고, 같은 검색어를 두 번 안 부른다 */
const CACHE_MS = 24 * 60 * 60 * 1000
const cache = new Map<string, { at: number; body: unknown }>()

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })

  const KEY = Deno.env.get("PIXABAY_API_KEY")
  if (!KEY) return json({ error: "PIXABAY_API_KEY is not set" }, 500)

  try {
    const { action, query, page, url } = await req.json()

    // ───── 검색 ─────
    if (action === "search") {
      const q = String(query ?? "").trim()
      if (!q) return json({ error: "query is required" }, 400)

      const params = new URLSearchParams({
        key: KEY,
        q,
        image_type: "photo",
        orientation: "horizontal",
        safesearch: "true",
        per_page: "24",
        page: String(Math.max(1, Number(page) || 1)),
      })
      const endpoint = `https://pixabay.com/api/?${params}`

      const hit = cache.get(endpoint)
      if (hit && Date.now() - hit.at < CACHE_MS) return json(hit.body)

      const res = await fetch(endpoint)
      if (!res.ok) return json({ error: `pixabay ${res.status}` }, 502)
      const data = await res.json()

      // 화면에 필요한 것만 추린다. 원본 응답을 그대로 흘리지 않는다
      const body = {
        total: data.totalHits ?? 0,
        hits: (data.hits ?? []).map((h: Record<string, unknown>) => ({
          id: String(h.id),
          preview: h.previewURL,
          large: h.largeImageURL,
          width: h.imageWidth,
          height: h.imageHeight,
          author: h.user,
          pageUrl: h.pageURL,
        })),
      }
      cache.set(endpoint, { at: Date.now(), body })
      return json(body)
    }

    // ───── 원본 바이트 ─────
    if (action === "fetch") {
      const target = String(url ?? "")
      // 받아 올 곳을 Pixabay CDN 으로 못 박는다 — 열어 두면 아무 주소나
      // 이 함수를 통해 부르는 통로(SSRF)가 된다
      if (!/^https:\/\/(cdn\.)?pixabay\.com\//.test(target)) {
        return json({ error: "not a pixabay url" }, 400)
      }

      const res = await fetch(target)
      if (!res.ok) return json({ error: `pixabay ${res.status}` }, 502)

      const type = res.headers.get("content-type") ?? "image/jpeg"
      if (!type.startsWith("image/")) return json({ error: "not an image" }, 502)

      const bytes = new Uint8Array(await res.arrayBuffer())
      let binary = ""
      for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i])

      return json({ contentType: type, dataUrl: `data:${type};base64,${btoa(binary)}` })
    }

    return json({ error: "unknown action" }, 400)
  } catch (e) {
    return json({ error: String(e?.message ?? e) }, 500)
  }
})
