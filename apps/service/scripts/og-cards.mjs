/**
 * 링크 미리보기 카드(og:image)를 그려 public/og 에 넣는다.
 *
 * 왜 스크립트인가 — 미리보기 카드는 화면과 달리 "한 장의 그림"이라, 크롤러가
 * JS 를 돌리지 않아도 보여야 한다. 그래서 빌드 산출물이 아니라 **미리 그려 커밋한
 * 정적 PNG** 로 둔다. 빌드(`pnpm build`)는 이 스크립트를 부르지 않는다 —
 * 부르면 CI 에 Chromium 이 필요해지고, 그림이 바뀌지도 않는데 매 배포가 느려진다.
 *
 * 왜 그림을 베껴 그리지 않는가 — 게임 그림은 홈 카드(pages/home/ui/art)가 이미
 * 갖고 있다. 여기서 다시 그리면 두 벌이 되어 한쪽만 바뀐다. 그래서 띄운 홈 화면에서
 * 카드에 마우스를 올려 **완성된 모습을 그대로 찍어** 카드 안에 붙인다.
 *
 * 쓰는 법 — 그림이나 문구를 바꾼 뒤 한 번 돌리고 결과 PNG 를 같이 커밋한다.
 *
 *   pnpm --filter @tangram/service build-only
 *   pnpm --filter @tangram/service og
 *
 * 내보내는 파일은 seo-prerender.mjs 의 OG_CARD 가 경로로 참조한다 — 파일명을
 * 바꾸면 그쪽도 같이 고쳐야 한다.
 */
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(ROOT, 'public/og')
const LOCALES_DIR = join(ROOT, 'src/shared/config/locales')
const LOCALES = ['ko', 'en', 'ja']
const PORT = 4196
const BASE = `http://localhost:${PORT}`

/** 페이스북·X·카카오가 공통으로 받아 주는 비율(1.91:1)에 가장 가까운 권장 크기 */
const CARD = { width: 1200, height: 630 }

/** 홈 화면의 카드 순서 — 홈처럼 카테고리로 묶는다 (pages/home/ui/HomeView.vue) */
const REGISTRY = JSON.parse(readFileSync(join(ROOT, 'src/shared/config/games.json'), 'utf8'))
const GAMES = REGISTRY.categories.flatMap((category) =>
  Object.keys(REGISTRY.games).filter((id) => REGISTRY.games[id].category === category),
)

// ─────────────────────────────── 메시지 ───────────────────────────────

/** app/providers/i18n.ts · seo-prerender.mjs 와 같은 방식으로 합친다 */
function loadMessages(locale) {
  const read = (p) => JSON.parse(readFileSync(join(LOCALES_DIR, p), 'utf8'))
  return {
    ...read(`${locale}.json`),
    ...read(`${locale}/meta.json`),
    ...read(`${locale}/contact.json`),
    ...read(`${locale}/common.json`),
  }
}

const MESSAGES = Object.fromEntries(LOCALES.map((l) => [l, loadMessages(l)]))

function t(locale, key) {
  const walk = (obj) => key.split('.').reduce((acc, part) => acc?.[part], obj)
  return walk(MESSAGES[locale]) ?? walk(MESSAGES.ko) ?? ''
}

/** 설명은 카드에서 두 줄이면 충분하다 — 첫 문장만 쓴다 */
function firstSentence(text) {
  const match = String(text).match(/^[^.。!?！？]*[.。!?！？]?/)
  return (match?.[0] || String(text)).trim()
}

// ─────────────────────────────── 카드 목록 ───────────────────────────────

/**
 * 그릴 카드. name 이 파일명이 된다(`<name>-<locale>.png`).
 * art: 'grid' 는 여섯 게임을 모아 보여 주는 홈·목차용.
 */
const CARDS = [
  {
    name: 'home',
    art: 'grid',
    text: (l) => ({ title: t(l, 'home.title'), desc: t(l, 'home.lead') }),
  },
  ...GAMES.map((game) => ({
    name: game,
    art: game,
    text: (l) => ({
      title: t(l, `home.${game}.title`),
      desc: firstSentence(t(l, `home.${game}.desc`)),
    }),
  })),
  ...GAMES.map((game) => ({
    name: `guide-${game}`,
    art: game,
    text: (l) => ({
      eyebrow: t(l, 'footer.guide'),
      title: t(l, `guide.${game}.name`),
      desc: firstSentence(t(l, `meta.guide.${game}.description`)),
    }),
  })),
]

// ─────────────────────────────── 그림 캡처 ───────────────────────────────

/**
 * 홈 화면의 카드마다 마우스를 올려 "맞춰진 뒤" 모습을 찍는다.
 * reducedMotion 을 켜면 base.css 의 `prefers-reduced-motion` 블록이 전환을
 * 즉시 끝내므로, 애니메이션 중간이 찍히는 일이 없다.
 */
async function captureArt(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  const page = await ctx.newPage()
  await page.goto(`${BASE}/ko/`, { waitUntil: 'networkidle' })
  // 그림만 떼어 카드의 흰 패널에 얹으므로, 홈에서 깔아 둔 회색 바탕을 지운다
  await page.addStyleTag({
    content: 'article.group div[aria-hidden="true"]{background:#fff!important}',
  })

  const cards = page.locator('article.group')
  if ((await cards.count()) !== GAMES.length) {
    throw new Error(
      `홈 카드가 ${await cards.count()}개다 — GAMES 목록(${GAMES.length}개)과 어긋난다`,
    )
  }

  const art = {}
  const css = await page.evaluate(
    () =>
      document.querySelector('link[rel=stylesheet][href^="/assets"]')?.getAttribute('href') ?? '',
  )

  for (const [index, game] of GAMES.entries()) {
    const card = cards.nth(index)
    await card.hover()
    // reducedMotion 은 전환 '시간'만 0 으로 만든다 — 조각마다 걸린 delay(최대 500ms)는
    // 그대로 흐르므로, 다 맞춰질 때까지 기다리지 않으면 중간 모습이 찍힌다
    await page.waitForTimeout(900)
    // 패딩이 붙은 바깥 상자가 아니라 그림 자체를 찍는다 — 카드 안에서 여백이 두 겹이 된다
    const shot = await card.locator('div[aria-hidden="true"] > *').screenshot({ type: 'png' })
    art[game] = `data:image/png;base64,${shot.toString('base64')}`

    // 다음 카드로 가기 전에 마우스를 치워 둔다 — 두 카드가 함께 켜지면 안 된다
    await page.mouse.move(0, 0)
  }

  await ctx.close()
  return { art, css }
}

/**
 * 그림 둘레의 흰 여백을 잘라낸다.
 *
 * 홈 카드의 그림틀(240×150)은 조각이 쉬는 자리까지 품고 있어서, 다 맞춰진 뒤에는
 * 절반이 빈칸이다. 그대로 쓰면 카드 한가운데에 작은 그림 하나가 떠 있게 된다.
 * 자르는 폭을 그림마다 적어 두면 그림이 바뀔 때 어긋나므로, 실제 픽셀에서 찾는다.
 */
async function cropToInk(page, src) {
  return page.evaluate(async (dataUrl) => {
    const img = new Image()
    img.src = dataUrl
    await img.decode()

    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)

    let left = canvas.width
    let top = canvas.height
    let right = -1
    let bottom = -1
    for (let y = 0; y < canvas.height; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const i = (y * canvas.width + x) * 4
        // 흰 바탕(과 거의 흰 것)은 내용으로 치지 않는다
        if (data[i + 3] < 8) continue
        if (data[i] > 249 && data[i + 1] > 249 && data[i + 2] > 249) continue
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
    if (right < 0) return dataUrl

    const pad = Math.round(Math.max(right - left, bottom - top) * 0.04)
    left = Math.max(0, left - pad)
    top = Math.max(0, top - pad)
    right = Math.min(canvas.width - 1, right + pad)
    bottom = Math.min(canvas.height - 1, bottom + pad)

    const w = right - left + 1
    const h = bottom - top + 1
    const out = document.createElement('canvas')
    out.width = w
    out.height = h
    out.getContext('2d').drawImage(canvas, left, top, w, h, 0, 0, w, h)
    return out.toDataURL('image/png')
  }, src)
}

// ─────────────────────────────── 카드 HTML ───────────────────────────────

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** 줄바꿈이 들어 있는 문구(home.title)는 그대로 살린다 */
const escLines = (s) => esc(s).replace(/\n/g, '<br />')

/** BrandMark.vue 와 같은 칠교 분할 — 한쪽만 바뀌면 로고가 둘이 된다 */
const BRAND_SVG = `
<svg viewBox="0 0 100 100" width="38" height="38">
  <polygon points="0,0 100,0 50,50" fill="#f4714e" />
  <polygon points="0,0 50,50 0,100" fill="#2194ff" />
  <polygon points="100,50 100,100 50,100" fill="#fbbf24" />
  <polygon points="100,0 100,50 75,25" fill="#8b7fe8" />
  <polygon points="50,50 75,25 100,50 75,75" fill="#34d399" />
  <polygon points="50,50 25,75 75,75" fill="#f472b6" />
  <polygon points="0,100 25,75 75,75 50,100" fill="#84cc16" />
</svg>`

function artMarkup(card, art) {
  if (card.art !== 'grid') return `<img class="art" src="${art[card.art]}" alt="" />`
  return `<div class="grid">${GAMES.map((g) => `<img src="${art[g]}" alt="" />`).join('')}</div>`
}

function cardHtml(card, locale, { art, css }) {
  const { eyebrow, title, desc } = card.text(locale)
  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8" />
<link rel="stylesheet" href="${BASE}${css}" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: ${CARD.width}px; height: ${CARD.height}px; display: flex; overflow: hidden;
    background: #fafbfc; color: #16181d;
    font-family: 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont,
      system-ui, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif;
  }
  .card { flex: 1; display: flex; align-items: center; gap: 48px; padding: 64px 72px; }
  .copy { width: 500px; display: flex; flex-direction: column; }
  .brand { display: flex; align-items: center; gap: 12px; font-size: 27px; font-weight: 800;
           letter-spacing: -0.02em; margin-bottom: 40px; }
  .eyebrow { font-size: 24px; font-weight: 700; color: #2194ff; margin-bottom: 14px; }
  h1 { font-size: ${card.art === 'grid' ? 56 : 68}px; font-weight: 800; line-height: 1.15;
       letter-spacing: -0.035em; }
  p { margin-top: 22px; font-size: 26px; line-height: 1.5; color: #4b5159;
      display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .url { margin-top: auto; padding-top: 36px; font-size: 22px; font-weight: 600; color: #868d96; }
  .panel { flex: 1; align-self: stretch; display: grid; place-items: center;
           background: #fff; border: 1px solid #e8eaed; border-radius: 28px;
           box-shadow: 0 24px 56px -28px rgba(22, 24, 29, 0.28); }
  .panel > .art { width: 76%; max-height: 80%; object-fit: contain; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 26px; place-items: center; }
  .grid img { max-width: 100%; max-height: 110px; object-fit: contain; }
</style>
</head>
<body>
  <div class="card">
    <div class="copy">
      <div class="brand">${BRAND_SVG}<span>PUZMU</span></div>
      ${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}
      <h1>${escLines(title)}</h1>
      <p>${esc(desc)}</p>
      <div class="url">puzmu.com</div>
    </div>
    <div class="panel">${artMarkup(card, art)}</div>
  </div>
</body>
</html>`
}

// ─────────────────────────────── 실행 ───────────────────────────────

function startPreview() {
  const child = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: 'ignore',
  })
  return child
}

async function waitForServer(timeoutMs = 20000) {
  const until = Date.now() + timeoutMs
  while (Date.now() < until) {
    try {
      const res = await fetch(`${BASE}/ko/`)
      if (res.ok) return
    } catch {
      /* 아직 안 떴다 */
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error('preview 서버가 뜨지 않았다. 먼저 build-only 를 돌렸는지 확인한다')
}

async function main() {
  const server = startPreview()
  const browser = await chromium.launch()
  try {
    await waitForServer()
    const assets = await captureArt(browser)

    const ctx = await browser.newContext({ viewport: CARD, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    await page.goto(`${BASE}/ko/`, { waitUntil: 'domcontentloaded' })
    for (const game of GAMES) assets.art[game] = await cropToInk(page, assets.art[game])

    mkdirSync(OUT_DIR, { recursive: true })

    for (const locale of LOCALES) {
      for (const card of CARDS) {
        await page.setContent(cardHtml(card, locale, assets), { waitUntil: 'networkidle' })
        await page.evaluate(() => document.fonts.ready)
        const png = await page.screenshot({ type: 'png' })
        writeFileSync(join(OUT_DIR, `${card.name}-${locale}.png`), png)
      }
    }
    console.log(`[og] 카드 ${CARDS.length * LOCALES.length}장 생성 → public/og`)
  } finally {
    await browser.close()
    server.kill()
  }
}

await main()
