import { test, expect, type Page } from '@playwright/test'

/**
 * 스모크 — "열리긴 하는가" 만 본다.
 *
 * 게임 규칙이나 랭킹 같은 건 건드리지 않는다. 라우팅·레이아웃·i18n 처럼
 * 한 번 깨지면 **모든 화면이 같이 죽는** 배선만 골라 지킨다.
 */

/** 헤더에 걸린 게임 메뉴 = 사용자가 실제로 들어가는 입구 전부 */
const GAME_PATHS = ['tangram', 'pentomino', 'memory', 'sequence', 'sliding', 'sudoku'] as const

/**
 * 페이지가 떴다고 볼 조건.
 *
 * 제목이나 문구로 보면 번역이 조금만 바뀌어도 깨진다. 그래서 구조만 본다 —
 * `#main` 은 App.vue 의 유일한 콘텐츠 랜드마크라 라우터가 끝까지 돌았다는 증거다.
 */
async function expectRendered(page: Page) {
  await expect(page.locator('#main')).toBeVisible()
  await expect(page.locator('header')).toBeVisible()
}

test.describe('라우팅', () => {
  test('언어가 없는 주소는 기본 언어로 돌려보낸다', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/ko\/?$/)
    await expectRendered(page)
  })

  for (const path of GAME_PATHS) {
    test(`/ko/${path} 가 열린다`, async ({ page }) => {
      await page.goto(`/ko/${path}`)
      await expectRendered(page)
    })
  }

  test('없는 주소는 404 화면으로 떨어진다 (에러로 죽지 않는다)', async ({ page }) => {
    await page.goto('/ko/이런-경로는-없다')
    await expectRendered(page)
  })
})

test.describe('다국어', () => {
  // <html lang> 은 스크린리더·검색엔진이 읽는 값이라 눈에 안 보여도 깨지면 안 된다
  for (const locale of ['ko', 'en', 'ja'] as const) {
    test(`/${locale} 로 들어가면 <html lang> 이 ${locale} 이다`, async ({ page }) => {
      await page.goto(`/${locale}/`)
      await expectRendered(page)
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
    })
  }
})

test.describe('헤더', () => {
  test('게임 메뉴로 이동하면 주소와 화면이 함께 바뀐다', async ({ page }) => {
    await page.goto('/ko/')
    await expectRendered(page)

    // 데스크톱 메뉴의 첫 항목(칠교놀이) — 모바일 메뉴와 겹치지 않게 nav 안에서만 찾는다
    await page.locator('header nav a[href$="/tangram"]').first().click()
    await expect(page).toHaveURL(/\/ko\/tangram/)
    await expectRendered(page)
  })
})

test.describe('콘솔', () => {
  test('홈에서 콘솔 에러가 나지 않는다', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()))
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/ko/')
    await expectRendered(page)

    expect(errors).toEqual([])
  })
})
