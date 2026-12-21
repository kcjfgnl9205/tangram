<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { GameCard } from '@/widgets/game-card'
import { RouteNames } from '@/app/router/router-name'

const { t } = useI18n()

const CATEGORIES = ['shape', 'memory', 'logic'] as const

/** '동작 줄이기' 를 켠 사용자에게는 부드러운 스크롤도 멀미라서 즉시 이동한다 */
const scrollTo = (id: (typeof CATEGORIES)[number]) => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document
    .getElementById(`home-cat-${id}`)
    ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}
</script>

<template>
  <div>
    <section class="max-w-[1440px] mx-auto px-5 pt-14 pb-10 md:pt-20">
      <span
        class="inline-flex items-center rounded-full border border-line bg-surface-sub px-3 py-1.5 text-body-xs font-semibold text-ink-2"
      >
        {{ t('home.badge') }}
      </span>
      <h1
        class="mt-4 text-[clamp(2rem,5.2vw,3.125rem)] font-bold leading-[1.28] tracking-[-0.035em] text-ink whitespace-pre-line"
      >
        {{ t('home.title') }}
      </h1>
      <p class="mt-4 text-body-lg text-ink-2">{{ t('home.lead') }}</p>
    </section>

    <section class="max-w-[1440px] mx-auto px-5 pb-20" aria-labelledby="home-games-title">
      <h2 id="home-games-title" class="sr-only">{{ t('home.gamesTitle') }}</h2>

      <!-- 카테고리 목차 — 눌러서 해당 섹션으로 이동 -->
      <nav class="mb-10 flex flex-wrap gap-2" :aria-label="t('home.categories.nav')">
        <button
          v-for="c in CATEGORIES"
          :key="c"
          type="button"
          class="cursor-pointer rounded-full border border-line bg-surface px-4 py-2 text-body-sm font-semibold text-ink-2 transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          @click="scrollTo(c)"
        >
          {{ t(`home.categories.${c}.title`) }}
        </button>
      </nav>

      <div class="flex flex-col gap-14">
        <section
          :id="`home-cat-shape`"
          class="scroll-mt-24"
          :aria-labelledby="`home-cat-shape-title`"
        >
          <h3
            :id="`home-cat-shape-title`"
            class="text-heading-sm font-bold tracking-[-0.03em] text-ink"
          >
            {{ t('home.categories.shape.title') }}
          </h3>
          <p class="mt-1 text-body-md text-ink-3">{{ t('home.categories.shape.desc') }}</p>
          <div class="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <GameCard
              :to="{ name: RouteNames.TANGRAM_LIST }"
              :title="t('home.tangram.title')"
              :description="t('home.tangram.desc')"
              :cta="t('home.tangram.cta')"
              art-class="bg-surface-sub"
            >
              <template #art>
                <!-- 흩어진 일곱 조각 -->
                <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
                  <g stroke="#fff" stroke-width="1.5" stroke-linejoin="round">
                    <polygon
                      points="0,0 64,0 32,32"
                      fill="var(--color-tan-1)"
                      transform="translate(14,18) rotate(-10)"
                    />
                    <polygon
                      points="0,0 32,32 0,64"
                      fill="var(--color-tan-2)"
                      transform="translate(176,14) rotate(12)"
                    />
                    <polygon
                      points="32,0 32,32 0,32"
                      fill="var(--color-tan-3)"
                      transform="translate(88,16) rotate(24)"
                    />
                    <polygon
                      points="16,0 16,32 0,16"
                      fill="var(--color-tan-4)"
                      transform="translate(128,70) rotate(-20)"
                    />
                    <polygon
                      points="0,16 16,0 32,16 16,32"
                      fill="var(--color-tan-5)"
                      transform="translate(190,86) rotate(8)"
                    />
                    <polygon
                      points="16,0 0,16 32,16"
                      fill="var(--color-tan-6)"
                      transform="translate(24,98) rotate(-8)"
                    />
                    <polygon
                      points="0,16 16,0 48,0 32,16"
                      fill="var(--color-tan-7)"
                      transform="translate(70,96) rotate(5)"
                    />
                  </g>
                </svg>
              </template>
            </GameCard>
            <GameCard
              :to="{ name: RouteNames.PENTOMINO_LIST }"
              :title="t('home.pentomino.title')"
              :description="t('home.pentomino.desc')"
              :cta="t('home.pentomino.cta')"
              art-class="bg-surface-sub"
            >
              <template #art>
                <!-- 다섯 칸짜리 조각 몇 개 -->
                <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
                  <g stroke="#fff" stroke-width="1.5" stroke-linejoin="round">
                    <g fill="var(--color-tan-1)" transform="translate(18,22) rotate(-8)">
                      <rect x="0" y="0" width="20" height="20" />
                      <rect x="20" y="0" width="20" height="20" />
                      <rect x="0" y="20" width="20" height="20" />
                      <rect x="20" y="20" width="20" height="20" />
                      <rect x="0" y="40" width="20" height="20" />
                    </g>
                    <g fill="var(--color-tan-3)" transform="translate(92,14) rotate(10)">
                      <rect x="0" y="0" width="20" height="20" />
                      <rect x="20" y="0" width="20" height="20" />
                      <rect x="40" y="0" width="20" height="20" />
                      <rect x="20" y="20" width="20" height="20" />
                      <rect x="20" y="40" width="20" height="20" />
                    </g>
                    <g fill="var(--color-tan-5)" transform="translate(172,16) rotate(-6)">
                      <rect x="0" y="0" width="20" height="20" />
                      <rect x="0" y="20" width="20" height="20" />
                      <rect x="0" y="40" width="20" height="20" />
                      <rect x="0" y="60" width="20" height="20" />
                      <rect x="20" y="60" width="20" height="20" />
                    </g>
                    <g fill="var(--color-tan-7)" transform="translate(62,86) rotate(6)">
                      <rect x="0" y="0" width="20" height="20" />
                      <rect x="20" y="0" width="20" height="20" />
                      <rect x="20" y="20" width="20" height="20" />
                      <rect x="20" y="40" width="20" height="20" />
                      <rect x="40" y="40" width="20" height="20" />
                    </g>
                  </g>
                </svg>
              </template>
            </GameCard>
            <GameCard
              :to="{ name: RouteNames.SLIDING }"
              :title="t('home.sliding.title')"
              :description="t('home.sliding.desc')"
              :cta="t('home.sliding.cta')"
              art-class="bg-surface-sub"
            >
              <template #art>
                <!-- 한 칸이 비어 있는 3×3 판 — 비어 있는 자리가 곧 이 퍼즐이다 -->
                <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
                  <g>
                    <rect x="60" y="8" width="38" height="38" rx="6" fill="var(--color-tan-1)" />
                    <rect x="102" y="8" width="38" height="38" rx="6" fill="var(--color-tan-2)" />
                    <rect x="144" y="8" width="38" height="38" rx="6" fill="var(--color-tan-3)" />
                    <rect x="60" y="50" width="38" height="38" rx="6" fill="var(--color-tan-4)" />
                    <rect x="102" y="50" width="38" height="38" rx="6" fill="var(--color-tan-5)" />
                    <rect x="144" y="50" width="38" height="38" rx="6" fill="var(--color-tan-6)" />
                    <rect x="60" y="92" width="38" height="38" rx="6" fill="var(--color-tan-7)" />
                    <rect x="102" y="92" width="38" height="38" rx="6" fill="var(--color-tan-1)" />
                    <!-- 오른쪽 아래 한 칸은 비워 둔다 -->
                    <rect
                      x="144"
                      y="92"
                      width="38"
                      height="38"
                      rx="6"
                      fill="none"
                      stroke="var(--color-line-strong)"
                      stroke-dasharray="4 4"
                    />
                  </g>
                </svg>
              </template>
            </GameCard>
          </div>
        </section>

        <section
          :id="`home-cat-memory`"
          class="scroll-mt-24"
          :aria-labelledby="`home-cat-memory-title`"
        >
          <h3
            :id="`home-cat-memory-title`"
            class="text-heading-sm font-bold tracking-[-0.03em] text-ink"
          >
            {{ t('home.categories.memory.title') }}
          </h3>
          <p class="mt-1 text-body-md text-ink-3">{{ t('home.categories.memory.desc') }}</p>
          <div class="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <GameCard
              :to="{ name: RouteNames.MEMORY }"
              :title="t('home.memory.title')"
              :description="t('home.memory.desc')"
              :cta="t('home.memory.cta')"
              art-class="bg-surface-sub"
            >
              <template #art>
                <!-- 뒤집힌 카드 몇 장 -->
                <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
                  <g>
                    <rect
                      x="16"
                      y="14"
                      width="64"
                      height="58"
                      rx="10"
                      fill="var(--color-primary)"
                    />
                    <rect
                      x="88"
                      y="14"
                      width="64"
                      height="58"
                      rx="10"
                      fill="#fff"
                      stroke="var(--color-line-strong)"
                      stroke-width="1.5"
                    />
                    <rect
                      x="160"
                      y="14"
                      width="64"
                      height="58"
                      rx="10"
                      fill="var(--color-primary)"
                    />
                    <rect
                      x="16"
                      y="82"
                      width="64"
                      height="58"
                      rx="10"
                      fill="#fff"
                      stroke="var(--color-line-strong)"
                      stroke-width="1.5"
                    />
                    <rect
                      x="88"
                      y="82"
                      width="64"
                      height="58"
                      rx="10"
                      fill="var(--color-primary)"
                    />
                    <rect
                      x="160"
                      y="82"
                      width="64"
                      height="58"
                      rx="10"
                      fill="#fff"
                      stroke="var(--color-line-strong)"
                      stroke-width="1.5"
                    />
                  </g>
                  <g
                    fill="#fff"
                    font-size="26"
                    font-weight="700"
                    text-anchor="middle"
                    font-family="sans-serif"
                  >
                    <text x="48" y="52">?</text>
                    <text x="192" y="52">?</text>
                    <text x="120" y="120">?</text>
                  </g>
                  <circle cx="120" cy="43" r="13" fill="var(--color-tan-1)" />
                  <polygon
                    points="48,93 65,125 31,125"
                    fill="var(--color-tan-5)"
                    stroke-linejoin="round"
                  />
                  <circle cx="192" cy="111" r="13" fill="var(--color-tan-1)" />
                </svg>
              </template>
            </GameCard>
            <GameCard
              :to="{ name: RouteNames.SEQUENCE }"
              :title="t('home.sequence.title')"
              :description="t('home.sequence.desc')"
              :cta="t('home.sequence.cta')"
              art-class="bg-surface-sub"
            >
              <template #art>
                <!-- 한 칸만 켜진 3×2 판 -->
                <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
                  <g>
                    <rect
                      x="36"
                      y="14"
                      width="52"
                      height="52"
                      rx="12"
                      fill="var(--color-tan-1)"
                      opacity="0.35"
                    />
                    <rect x="94" y="14" width="52" height="52" rx="12" fill="var(--color-tan-2)" />
                    <rect
                      x="152"
                      y="14"
                      width="52"
                      height="52"
                      rx="12"
                      fill="var(--color-tan-3)"
                      opacity="0.35"
                    />
                    <rect
                      x="36"
                      y="76"
                      width="52"
                      height="52"
                      rx="12"
                      fill="var(--color-tan-4)"
                      opacity="0.35"
                    />
                    <rect
                      x="94"
                      y="76"
                      width="52"
                      height="52"
                      rx="12"
                      fill="var(--color-tan-5)"
                      opacity="0.35"
                    />
                    <rect
                      x="152"
                      y="76"
                      width="52"
                      height="52"
                      rx="12"
                      fill="var(--color-tan-6)"
                      opacity="0.35"
                    />
                  </g>
                  <g
                    fill="#fff"
                    font-size="22"
                    font-weight="700"
                    text-anchor="middle"
                    font-family="sans-serif"
                  >
                    <text x="120" y="48">1</text>
                  </g>
                </svg>
              </template>
            </GameCard>
          </div>
        </section>

        <section
          :id="`home-cat-logic`"
          class="scroll-mt-24"
          :aria-labelledby="`home-cat-logic-title`"
        >
          <h3
            :id="`home-cat-logic-title`"
            class="text-heading-sm font-bold tracking-[-0.03em] text-ink"
          >
            {{ t('home.categories.logic.title') }}
          </h3>
          <p class="mt-1 text-body-md text-ink-3">{{ t('home.categories.logic.desc') }}</p>
          <div class="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <GameCard
              :to="{ name: RouteNames.SUDOKU }"
              :title="t('home.sudoku.title')"
              :description="t('home.sudoku.desc')"
              :cta="t('home.sudoku.cta')"
              art-class="bg-surface-sub"
            >
              <template #art>
                <!-- 4×4 판에 모양 넷 — 숫자를 모르는 아이도 푼다는 걸 그림으로 말한다 -->
                <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
                  <rect
                    x="56"
                    y="11"
                    width="128"
                    height="128"
                    rx="8"
                    fill="#fff"
                    stroke="var(--color-ink-2)"
                    stroke-width="3"
                  />
                  <g stroke="var(--color-line)" stroke-width="1">
                    <path d="M88 11V139M152 11V139M56 43H184M56 107H184" />
                  </g>
                  <g stroke="var(--color-ink-3)" stroke-width="2">
                    <path d="M120 11V139M56 75H184" />
                  </g>
                  <circle cx="72" cy="27" r="9" fill="#E5484D" />
                  <path d="M168 51 176 67 160 67Z" fill="#F5A524" />
                  <rect x="95" y="82" width="18" height="18" rx="2" fill="#30A46C" />
                  <path d="M136 114 145 123 136 132 127 123Z" fill="#00A2C7" />
                </svg>
              </template>
            </GameCard>
          </div>
        </section>
      </div>

      <p class="mt-8 text-center text-body-md text-ink-3">{{ t('home.more') }}</p>
    </section>
  </div>
</template>
