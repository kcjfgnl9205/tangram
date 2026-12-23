/**
 * 빌드 산출물(dist)에 경로·언어별 HTML 을 만들어 넣는다.
 *
 * 왜 필요한가 — 이 앱은 CSR SPA 라 모든 주소가 같은 index.html 하나를 받는다.
 * 제목·설명·canonical·hreflang 은 라우터 가드(app/router)가 JS 실행 후 DOM 에
 * 끼워 넣으므로, JS 를 돌리지 않는 크롤러(네이버·다음·빙·링크 미리보기)에게는
 * 모든 페이지가 "한국어 홈" 한 장으로 보인다. 영어·일본어 주소도 마찬가지다.
 *
 * 그래서 빌드가 끝난 뒤 고정 라우트마다 head 를 채운 HTML 을 미리 써 둔다.
 * 본문(body)은 여전히 비어 있고 JS 가 그린다 — 여기서 바꾸는 것은 head 뿐이다.
 * 대신 글이 있는 페이지(소개·FAQ)는 JSON-LD 로 본문 텍스트를 함께 실어 보낸다.
 *
 * 라우트를 추가하면 아래 PAGES 에 한 줄 넣는다. 사이트맵도 같은 표에서 만들므로
 * 둘이 어긋나지 않는다.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')
const LOCALES_DIR = join(ROOT, 'src/shared/config/locales')

const ORIGIN = 'https://www.puzmu.com'
const LOCALES = ['ko', 'en', 'ja']
/** hreflang x-default 가 가리킬 언어 — 사이트맵의 대표 언어와 맞춘다 */
const DEFAULT_LOCALE = 'ko'
const SITE_NAME = 'PUZMU'

/**
 * 링크 미리보기 카드 — scripts/og-cards.mjs 가 그려 public/og 에 커밋해 둔 PNG.
 *
 * 왜 WebP 가 아닌가 — 미리보기를 긁어 가는 쪽(카카오·네이버·슬랙 등)은 브라우저보다
 * 보수적이라 WebP 에서 그림이 비는 사례가 보고된다. 카드 한 장 아끼자고 미리보기를
 * 잃을 이유가 없어 PNG 로 둔다.
 *
 * 크기는 세 곳(페이스북·X·카카오)이 공통으로 받아 주는 1.91:1 로 고정이고,
 * og:image:width/height 로 같이 알려 준다 — 알려 주지 않으면 처음 긁는 순간
 * 그림을 아직 못 받아 '글자만 있는 카드'가 되는 일이 있다.
 */
const OG_CARD = { width: '1200', height: '630', type: 'image/png' }

/** 미리보기 카드를 가진 게임 — public/og/<이름>-<locale>.png */
const CARD_GAMES = new Set(['tangram', 'pentomino', 'memory', 'sequence', 'sliding', 'sudoku'])

/** og:locale 은 언어 코드가 아니라 로케일 코드를 받는다 */
const OG_LOCALE = { ko: 'ko_KR', en: 'en_US', ja: 'ja_JP' }
/** JSON-LD offers 의 통화 — 가격은 0(무료)이지만 통화는 있어야 유효하다 */
const CURRENCY = { ko: 'KRW', en: 'USD', ja: 'JPY' }

/**
 * 미리 그려 둘 고정 라우트.
 *
 * `:id` 가 붙는 도안 상세는 DB 에서 오므로 여기 없다 — 빌드 시점에 목록을 알 수 없다.
 *
 * kind — JSON-LD 를 무엇으로 붙일지. lastmod — 사이트맵용, 내용이 바뀔 때 올린다.
 */
const PAGES = [
  {
    path: '',
    key: 'meta.home',
    kind: 'home',
    priority: '1.0',
    freq: 'weekly',
    lastmod: '2025-10-03',
  },
  {
    path: 'tangram',
    key: 'meta.tangram.list',
    crumb: 'meta.tangram.title',
    kind: 'game',
    game: 'tangram',
    priority: '0.9',
    freq: 'weekly',
    lastmod: '2025-10-03',
  },
  {
    path: 'tangram/playground',
    key: 'meta.tangram.create',
    crumb: 'meta.tangram.create.title',
    kind: 'page',
    priority: '0.6',
    freq: 'monthly',
    lastmod: '2025-10-03',
  },
  {
    path: 'pentomino',
    key: 'meta.pentomino.list',
    crumb: 'meta.pentomino.title',
    kind: 'game',
    game: 'pentomino',
    priority: '0.9',
    freq: 'weekly',
    lastmod: '2026-12-16',
  },
  {
    path: 'pentomino/playground',
    key: 'meta.pentomino.create',
    crumb: 'meta.pentomino.create.title',
    kind: 'page',
    priority: '0.6',
    freq: 'monthly',
    lastmod: '2026-12-16',
  },
  {
    path: 'memory',
    key: 'meta.memory',
    crumb: 'meta.memory.title',
    kind: 'game',
    game: 'memory',
    priority: '0.8',
    freq: 'weekly',
    lastmod: '2026-12-06',
  },
  {
    path: 'sequence',
    key: 'meta.sequence',
    crumb: 'meta.sequence.title',
    kind: 'game',
    game: 'sequence',
    priority: '0.8',
    freq: 'weekly',
    lastmod: '2026-12-06',
  },
  {
    path: 'sliding',
    key: 'meta.sliding',
    crumb: 'meta.sliding.title',
    kind: 'game',
    game: 'sliding',
    priority: '0.8',
    freq: 'weekly',
    lastmod: '2026-12-17',
  },
  {
    path: 'sudoku',
    key: 'meta.sudoku',
    crumb: 'meta.sudoku.title',
    kind: 'game',
    game: 'sudoku',
    priority: '0.8',
    freq: 'weekly',
    lastmod: '2026-12-18',
  },
  {
    path: 'guide',
    key: 'meta.guide.index',
    crumb: 'footer.guide',
    kind: 'page',
    priority: '0.7',
    freq: 'monthly',
    lastmod: '2026-12-17',
  },
  {
    path: 'guide/tangram',
    key: 'meta.guide.tangram',
    crumb: 'guide.tangram.name',
    kind: 'guide',
    game: 'tangram',
    priority: '0.8',
    freq: 'monthly',
    lastmod: '2026-12-17',
  },
  {
    path: 'guide/pentomino',
    key: 'meta.guide.pentomino',
    crumb: 'guide.pentomino.name',
    kind: 'guide',
    game: 'pentomino',
    priority: '0.8',
    freq: 'monthly',
    lastmod: '2026-12-17',
  },
  {
    path: 'guide/memory',
    key: 'meta.guide.memory',
    crumb: 'guide.memory.name',
    kind: 'guide',
    game: 'memory',
    priority: '0.7',
    freq: 'monthly',
    lastmod: '2026-12-17',
  },
  {
    path: 'guide/sequence',
    key: 'meta.guide.sequence',
    crumb: 'guide.sequence.name',
    kind: 'guide',
    game: 'sequence',
    priority: '0.7',
    freq: 'monthly',
    lastmod: '2026-12-17',
  },
  {
    path: 'guide/sliding',
    key: 'meta.guide.sliding',
    crumb: 'guide.sliding.name',
    kind: 'guide',
    game: 'sliding',
    priority: '0.7',
    freq: 'monthly',
    lastmod: '2026-12-17',
  },
  {
    path: 'guide/sudoku',
    key: 'meta.guide.sudoku',
    crumb: 'guide.sudoku.name',
    kind: 'guide',
    game: 'sudoku',
    priority: '0.7',
    freq: 'monthly',
    lastmod: '2026-12-18',
  },
  {
    path: 'faq',
    key: 'meta.faq',
    crumb: 'faq.title',
    kind: 'faq',
    priority: '0.6',
    freq: 'monthly',
    lastmod: '2026-12-06',
  },
]

/**
 * 도안 상세는 DB 에서 온다 — 빌드할 때 한 번 읽어서 같이 그려 둔다.
 *
 * 엣지에서 요청마다 메타를 끼워 넣는 방법(Pages Function)도 있지만, 그러면
 * 모든 요청이 우리 코드를 지나가게 된다. 도안이 늘어나는 속도는 배포 주기보다
 * 느리므로 빌드 시점으로 충분하고, 운영 중에 깨질 구석이 없다.
 *
 * Supabase 에 닿지 못하면 상세 페이지만 건너뛰고 나머지는 그대로 만든다 —
 * 여기서 빌드를 세우면 배포 전체가 멈춘다.
 */
const DETAIL_SOURCES = [
  { table: 'tangrams', path: 'tangram', key: 'meta.tangram.detail', untitled: 'tangram.untitled' },
  {
    table: 'pentominos',
    path: 'pentomino',
    key: 'meta.pentomino.detail',
    untitled: 'pentomino.untitled',
  },
]

/** .env 는 Vite 가 앱에 넣어 주는 값이라, 빌드 스크립트는 직접 읽어야 한다 */
function readEnv(name) {
  if (process.env[name]) return process.env[name]
  for (const file of ['.env.local', '.env']) {
    const full = join(ROOT, file)
    if (!existsSync(full)) continue
    const line = readFileSync(full, 'utf8')
      .split('\n')
      .find((l) => l.trim().startsWith(`${name}=`))
    if (line)
      return line
        .slice(line.indexOf('=') + 1)
        .trim()
        .replace(/^["']|["']$/g, '')
  }
  return ''
}

/** filter 는 테이블마다 다르다 — translation_meta 에는 deleted_at 이 없다 */
async function fetchAll(base, apikey, table, select, filter = '') {
  const url = `${base}/rest/v1/${table}?select=${select}&order=id.asc${filter}`
  const res = await fetch(url, { headers: { apikey, Authorization: `Bearer ${apikey}` } })
  if (!res.ok) throw new Error(`${table} ${res.status} ${await res.text()}`)
  return res.json()
}

/**
 * CLAUDE.md 의 제목 규칙과 같은 순서다 — 공식 도안은 translation_meta 의 번역,
 * 사용자 도안은 작성자가 쓴 원문, 둘 다 없으면 "이름 없는 도안".
 * entities/tangram/lib/title.ts 와 짝을 이루므로 한쪽만 고치지 않는다.
 */
function itemTitle(item, locale, translations, untitledKey) {
  const translated = item.key ? translations.get(item.key)?.[locale] : ''
  return translated || item.title?.trim() || t(locale, untitledKey)
}

async function loadDetailPages() {
  const base = readEnv('VITE_SUPABASE_URL')
  const apikey = readEnv('VITE_SUPABASE_PUBLISHABLE_KEY')
  if (!base || !apikey) {
    console.warn('[seo] Supabase 환경변수가 없어 도안 상세는 건너뛴다')
    return []
  }

  try {
    const meta = await fetchAll(base, apikey, 'translation_meta', '*')
    const translations = new Map(meta.map((row) => [row.key, row]))

    const pages = []
    let skipped = 0
    for (const src of DETAIL_SOURCES) {
      const rows = await fetchAll(
        base,
        apikey,
        src.table,
        'id,key,title,thumbnail_url,created_at,updated_at',
        '&deleted_at=is.null',
      )
      for (const row of rows) {
        // 이름이 없으면 세 언어 모두 "이름 없는 도안" 한 장이 된다. 871개 중
        // 463개가 여기 해당해서, 그대로 내보내면 제목·설명이 똑같은 페이지가
        // 수백 장 쌓인다 — 검색엔진은 그걸 중복으로 묶어 대부분 버린다.
        const named =
          Boolean(row.title?.trim()) || LOCALES.some((l) => translations.get(row.key)?.[l])
        if (!named) {
          skipped += 1
          continue
        }
        pages.push({
          path: `${src.path}/${row.id}`,
          key: src.key,
          kind: 'detail',
          priority: '0.5',
          freq: 'monthly',
          lastmod: (row.updated_at || row.created_at || '').slice(0, 10) || '2026-12-17',
          image: row.thumbnail_url ? `https://cdn.puzmu.com/${row.thumbnail_url}` : null,
          titleFor: (locale) => itemTitle(row, locale, translations, src.untitled),
        })
      }
    }
    console.log(`[seo] 도안 상세 ${pages.length}개 (이름 없는 ${skipped}개는 제외)`)
    return pages
  } catch (e) {
    console.warn(`[seo] 도안 상세를 읽지 못해 건너뛴다 — ${e.message}`)
    return []
  }
}

// ─────────────────────────────── 메시지 ───────────────────────────────

/** app/providers/i18n.ts 와 같은 방식으로 합친다 — 한쪽만 바뀌면 값이 어긋난다 */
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

/** 점 표기 키를 따라간다. 없으면 기본 언어로 폴백 — vue-i18n 과 같은 동작 */
function t(locale, key) {
  const walk = (obj) => key.split('.').reduce((acc, part) => acc?.[part], obj)
  const value = walk(MESSAGES[locale])
  if (typeof value === 'string') return value
  const fallback = walk(MESSAGES[DEFAULT_LOCALE])
  return typeof fallback === 'string' ? fallback : ''
}

function node(locale, key) {
  const walk = (obj) => key.split('.').reduce((acc, part) => acc?.[part], obj)
  return walk(MESSAGES[locale]) ?? walk(MESSAGES[DEFAULT_LOCALE])
}

// ─────────────────────────────── 조각 ───────────────────────────────

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

/**
 * 호스팅(Cloudflare Pages)은 `/ko/sudoku` 를 `/ko/sudoku/` 로 308 돌려보낸다.
 * canonical·og:url·사이트맵이 슬래시 없는 쪽을 가리키면 전부 리다이렉트를 가리키는
 * 셈이고, 리다이렉트를 따라가지 않는 미리보기 수집기는 카드를 못 만든다.
 * 그래서 실제로 서빙되는 주소(끝 슬래시)와 같은 모양으로 적는다.
 */
const urlOf = (locale, path) => `${ORIGIN}/${locale}/${path ? `${path}/` : ''}`

const meta = (attr, name, content) =>
  content ? `    <meta ${attr}="${name}" content="${esc(content)}" />` : ''

/** `</script>` 가 JSON 안에 들어오면 스크립트가 거기서 끊긴다 */
const jsonLd = (data) =>
  `    <script type="application/ld+json">${JSON.stringify(data).replace(/<\//g, '<\\/')}</script>`

/**
 * 이 페이지가 쓸 미리보기 카드. PAGES 에 따로 적지 않고 경로에서 고른다 —
 * 라우트를 추가할 때 적어야 할 곳이 한 군데 늘지 않게.
 */
function cardOf(page) {
  if (page.kind === 'guide') return `guide-${page.game}`
  if (page.game) return page.game
  // tangram/playground 처럼 게임에 딸린 페이지는 그 게임 카드를 같이 쓴다
  const head = page.path.split('/')[0]
  return CARD_GAMES.has(head) ? head : 'home'
}

/**
 * 도안 상세는 썸네일이 곧 내용이라 카드 대신 썸네일을 쓴다. 다만 썸네일은 거의
 * 정사각형(1080×1080·990×1080)이라 가로로 긴 카드로 선언하면 위아래가 잘린다 —
 * X 에서는 summary(작은 정사각 썸네일)로 내보낸다. 크기는 장마다 달라서 알리지 않고
 * 수집기가 직접 재게 둔다.
 */
function ogImage(locale, page) {
  if (page.kind === 'detail' && page.image) {
    return { url: page.image, card: 'summary' }
  }
  return {
    url: `${ORIGIN}/og/${cardOf(page)}-${locale}.png`,
    card: 'summary_large_image',
    ...OG_CARD,
  }
}

// ─────────────────────────────── JSON-LD ───────────────────────────────

/** 본문이 비어 있는 HTML 이라, 글이 있는 페이지는 이쪽으로 텍스트를 실어 보낸다 */
function faqEntries(locale, page) {
  if (page.kind === 'guide') {
    const faq = node(locale, `guide.${page.game}.faq`)
    return faq ? Object.values(faq) : []
  }
  if (page.kind === 'faq') {
    const common = node(locale, 'faq.common')
    return common ? Object.values(common) : []
  }
  return []
}

/**
 * 검색 결과에 그대로 찍히는 라벨이라 SEO 제목("칠교놀이란? 규칙·역사… | PUZMU")이
 * 아니라 짧은 이름("칠교놀이")을 쓴다. crumb 이 없으면 제목으로 떨어진다.
 */
function crumbName(locale, page, title) {
  return (page.crumb && t(locale, page.crumb)) || title
}

function breadcrumb(locale, page, title) {
  const crumbs = [{ name: SITE_NAME, url: urlOf(locale, '') }]
  // guide/tangram 처럼 두 단계인 주소는 중간 단계(guide)도 넣는다
  const parentPath = page.path.includes('/') ? page.path.split('/')[0] : null
  const parent = parentPath && PAGES.find((p) => p.path === parentPath)
  if (parent) crumbs.push({ name: crumbName(locale, parent, ''), url: urlOf(locale, parentPath) })
  if (page.path)
    crumbs.push({ name: crumbName(locale, page, title), url: urlOf(locale, page.path) })

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  }
}

function structuredData(locale, page, { title, description, image }) {
  const url = urlOf(locale, page.path)
  const blocks = [breadcrumb(locale, page, title)]

  // 도안 한 장 — 썸네일이 곧 내용이라 이미지를 함께 준다
  if (page.kind === 'detail') {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'Game',
      name: title,
      description,
      url,
      inLanguage: locale,
      ...(image ? { image } : {}),
    })
  }

  if (page.kind === 'home') {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url,
      description,
      inLanguage: locale,
    })
  }

  // 설치도 결제도 없이 브라우저에서 바로 도는 게임이라는 걸 알린다
  if (page.kind === 'game') {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: title,
      description,
      url,
      applicationCategory: 'GameApplication',
      operatingSystem: 'Web',
      inLanguage: locale,
      offers: { '@type': 'Offer', price: '0', priceCurrency: CURRENCY[locale] },
    })
  }

  const faq = faqEntries(locale, page)
  if (faq.length) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: locale,
      mainEntity: faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    })
  }

  return blocks
}

// ─────────────────────────────── HTML ───────────────────────────────

/**
 * 빌드된 index.html 에서 기본값으로 박아 둔 SEO 태그를 걷어내고,
 * 이 페이지의 것으로 바꿔 끼운다. 걷어내지 않으면 같은 태그가 두 벌이 된다.
 */
function stripDefaults(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/g, '')
    .replace(/[ \t]*<meta[^>]*name="description"[^>]*>\s*/g, '')
    .replace(/[ \t]*<meta[^>]*name="keywords"[^>]*>\s*/g, '')
    .replace(/[ \t]*<meta[^>]*property="og:[^"]*"[^>]*>\s*/g, '')
    .replace(/[ \t]*<meta[^>]*name="twitter:[^"]*"[^>]*>\s*/g, '')
}

function headFor(locale, page) {
  // 상세 페이지는 도안 이름을 앞에 붙인다 — 수백 장이 똑같은 제목·설명을 달고
  // 있으면 검색엔진이 중복으로 묶는다.
  //
  // 형식은 지어내지 않고 앱이 쓰는 것과 똑같이 맞춘다("물고기 - 칠교놀이 풀기").
  // 어긋나면 크롤러가 받은 HTML 과 JS 가 그린 화면의 제목이 달라진다.
  // → pages/tangram/ui/TangramDetailView.vue 의 useDocumentTitle 호출
  const own = page.titleFor?.(locale)
  const baseTitle = t(locale, `${page.key}.title`)
  const base = t(locale, `${page.key}.description`)
  const title = own ? `${own} - ${baseTitle}` : baseTitle
  const description = own ? `${own} - ${base}` : base
  const keywords = t(locale, `${page.key}.keywords`)
  const img = ogImage(locale, page)
  const image = img.url
  const url = urlOf(locale, page.path)

  const lines = [
    `    <title>${esc(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'keywords', keywords),
    `    <link rel="canonical" href="${url}" />`,
    ...LOCALES.map(
      (l) => `    <link rel="alternate" hreflang="${l}" href="${urlOf(l, page.path)}" />`,
    ),
    `    <link rel="alternate" hreflang="x-default" href="${urlOf(DEFAULT_LOCALE, page.path)}" />`,
    // 글이 본문인 페이지는 article — 미리보기와 검색 양쪽에서 '읽을거리'로 잡힌다
    meta('property', 'og:type', page.kind === 'guide' ? 'article' : 'website'),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:locale', OG_LOCALE[locale]),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', img.width),
    meta('property', 'og:image:height', img.height),
    meta('property', 'og:image:type', img.type),
    meta('property', 'og:image:alt', title),
    meta('name', 'twitter:card', img.card),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', title),
    ...structuredData(locale, page, { title, description, image }).map(jsonLd),
  ]

  return lines.filter(Boolean).join('\n')
}

function render(template, locale, page) {
  return stripDefaults(template)
    .replace(/<html lang="[^"]*">/, `<html lang="${locale}">`)
    .replace('</head>', `${headFor(locale, page)}\n  </head>`)
}

// ─────────────────────────────── 사이트맵 ───────────────────────────────

function sitemap(pages) {
  const urls = LOCALES.flatMap((locale) =>
    pages.map((page) =>
      [
        '  <url>',
        `    <loc>${urlOf(locale, page.path)}</loc>`,
        ...LOCALES.map(
          (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${urlOf(l, page.path)}"/>`,
        ),
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlOf(DEFAULT_LOCALE, page.path)}"/>`,
        `    <lastmod>${page.lastmod}T00:00:00+09:00</lastmod>`,
        `    <changefreq>${page.freq}</changefreq>`,
        `    <priority>${page.priority}</priority>`,
        '  </url>',
      ].join('\n'),
    ),
  )

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!-- scripts/seo-prerender.mjs 가 만든다. 손으로 고치지 않는다. -->',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

// ─────────────────────────────── 실행 ───────────────────────────────

async function main() {
  const indexPath = join(DIST, 'index.html')
  if (!existsSync(indexPath)) {
    console.error(`[seo] ${indexPath} 가 없다. 빌드를 먼저 돌려야 한다.`)
    process.exit(1)
  }

  const template = readFileSync(indexPath, 'utf8')
  const pages = [...PAGES, ...(await loadDetailPages())]
  let count = 0

  for (const locale of LOCALES) {
    for (const page of pages) {
      const out = join(DIST, locale, page.path, 'index.html')
      mkdirSync(dirname(out), { recursive: true })
      writeFileSync(out, render(template, locale, page), 'utf8')
      count += 1
    }
  }

  // public/sitemap.xml 이 남아 있으면 손으로 쓴 옛 버전이 이걸 덮는다
  rmSync(join(DIST, 'sitemap.xml'), { force: true })
  writeFileSync(join(DIST, 'sitemap.xml'), sitemap(pages), 'utf8')

  console.log(
    `[seo] HTML ${count}개 · sitemap ${count}개 주소 생성 (고정 ${PAGES.length} + 상세 ${pages.length - PAGES.length}, ×${LOCALES.length}개 언어)`,
  )
}

await main()
