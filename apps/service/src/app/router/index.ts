import { createRouter, createWebHistory } from 'vue-router'
import { i18n } from '@/app/providers/i18n'
import { homeRoute } from '@/pages/home'
import { tangramRoute } from '@/pages/tangram'
import { pentominoRoute } from '@/pages/pentomino'
import { loginRoute } from '@/pages/login'
import { signupRoute } from '@/pages/signup'
import { shopRoute } from '@/pages/shop'
import { memoryRoute } from '@/pages/memory'
import { sequenceRoute } from '@/pages/sequence'
import { slidingRoute } from '@/pages/sliding'
import { sudokuRoute } from '@/pages/sudoku'
import { faqRoute } from '@/pages/faq'
import { contactRoute } from '@/pages/contact'
import { guideRoutes } from '@/pages/guide'
import { SHOP_ENABLED } from '@/shared/config/features'
import { errorRoute } from '@/pages/error'
import { notFoundRoute } from '@/pages/not-found'
import { useMetaStore } from '@/entities/meta'
import type { Locale } from '@/shared/types'
import { updateAlternate, updateCanonical, updateMetaTag, updateOgTag } from '@/shared/lib'

export const SUPPORTED_LOCALES = ['en', 'ko', 'ja'] as const

const routes = [
  {
    path: `/:locale(${SUPPORTED_LOCALES.join('|')})?`,
    children: [
      homeRoute,
      tangramRoute,
      pentominoRoute,
      loginRoute,
      signupRoute,
      memoryRoute,
      sequenceRoute,
      slidingRoute,
      sudokuRoute,
      faqRoute,
      contactRoute,
      ...guideRoutes,
      // 공개 전까지 등록하지 않는다 — 주소를 직접 쳐도 catch-all 이 404 로 보낸다
      ...(SHOP_ENABLED ? [shopRoute] : []),
      errorRoute,
      notFoundRoute, // catch-all, 반드시 마지막
    ],
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // 1. 뒤로가기/앞으로가기 시 이전 위치 복원
    if (savedPosition) {
      return savedPosition
    }
    // 2. 언어 변경 시 스크롤 유지
    // 예: /en/home → /ja/home
    const getPathWithoutLocale = (path: string) => {
      return path.replace(/^\/(ko|en|ja)(\/|$)/, '/')
    }

    const fromPath = getPathWithoutLocale(from.path)
    const toPath = getPathWithoutLocale(to.path)

    // 경로는 동일하고 언어만 바뀐 경우 → 스크롤 유지
    if (fromPath === toPath) {
      return false
    }

    // 3. 그 외의 경우는 맨 위로 이동
    return { top: 0 }
  },
})

router.beforeEach(async (to, _, next) => {
  let locale = to.params.locale as Locale | undefined

  if (!locale || !SUPPORTED_LOCALES.includes(locale)) {
    locale = (localStorage.getItem('lang') as Locale) || 'ko'
    return next(`/${locale}${to.fullPath}`)
  }

  i18n.global.locale.value = locale
  localStorage.setItem('lang', locale)
  // A11y: 스크린리더·검색엔진이 페이지 언어 식별 가능하도록 <html lang> 동기화
  document.documentElement.lang = locale

  // 다국어 스토어 저장 — 앱당 1회만 로드하고 이후 네비게이션에서는 캐시를 쓴다
  await useMetaStore().ensureLoaded()

  // Title
  const titleKey = to.meta?.titleKey as string
  if (titleKey) {
    document.title = i18n.global.t(titleKey)
    updateOgTag('og:title', i18n.global.t(titleKey))
  }

  // Description
  const descKey = to.meta?.descriptionKey as string
  if (descKey) {
    const desc = i18n.global.t(descKey)
    updateMetaTag('description', desc)
    updateOgTag('og:description', desc)
  }

  // Keywords
  const keywordsKey = to.meta?.keywordsKey as string
  if (keywordsKey) {
    updateMetaTag('keywords', i18n.global.t(keywordsKey))
  }

  // OG Image
  if (to.meta?.ogImage) {
    updateOgTag('og:image', to.meta.ogImage as string)
  }

  // Canonical
  // 쿼리·해시는 빼고 경로만 쓴다 — ?page=2 같은 변형이 별개 페이지로 잡히지 않게
  const canonical = (to.meta?.canonical as string) || `https://www.puzmu.com${to.path}`
  if (canonical) {
    updateCanonical(canonical)
    updateOgTag('og:url', canonical)
  }

  // 같은 페이지의 언어별 주소 — 검색엔진이 사용자 언어에 맞는 쪽을 보여 준다.
  // x-default 는 사이트맵의 대표 언어(ko)와 맞춘다
  const pathWithoutLocale = to.path.replace(/^\/(ko|en|ja)(?=\/|$)/, '')
  for (const lang of SUPPORTED_LOCALES) {
    updateAlternate(lang, `https://www.puzmu.com/${lang}${pathWithoutLocale}`)
  }
  updateAlternate('x-default', `https://www.puzmu.com/ko${pathWithoutLocale}`)

  next()
})

export default router
