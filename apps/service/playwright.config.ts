import { defineConfig, devices } from '@playwright/test'

/**
 * E2E 는 dev 서버가 아니라 **빌드 산출물**을 띄워서 검사한다.
 * dev 서버는 HMR·소스맵이 끼어 실제 배포본과 다르게 동작한다(rules/50).
 *
 * `build` 대신 `build-only` 를 쓰는 이유 — `build` 는 type-check 와 SEO 프리렌더까지
 * 함께 돈다. 타입은 이미 별도 게이트가 보고, 프리렌더는 정적 HTML 을 더 얹을 뿐이라
 * 스모크 범위에서는 SPA 경로만 봐도 충분하다. 프리렌더까지 포함해 검사해야 하면
 * 아래 command 를 `pnpm run build && ...` 로 바꾼다.
 */
const PORT = 4173

export default defineConfig({
  testDir: './e2e',
  // CI 에서는 .only 가 남아 있으면 전체를 통과시켜 버리므로 실패시킨다
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['html'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm run build-only && pnpm run preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})
