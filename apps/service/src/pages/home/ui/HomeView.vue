<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { GameCard } from '@/widgets/game-card'
import { RouteNames } from '@/app/router/router-name'

const { t } = useI18n()
</script>

<template>
  <div class="bg-amber-50">
    <section class="max-w-[1120px] mx-auto px-5 pt-14 pb-8 md:pt-20">
      <span
        class="inline-flex items-center rounded-full border-2 border-ink bg-white px-3.5 py-1.5 text-body-sm font-bold text-ink"
      >
        {{ t('home.badge') }}
      </span>
      <h1
        class="mt-5 text-[clamp(2.125rem,5.6vw,3.5rem)] font-extrabold leading-[1.2] tracking-[-0.04em] text-ink whitespace-pre-line"
      >
        {{ t('home.title') }}
      </h1>
      <p class="mt-4 max-w-[40ch] text-body-lg text-ink-2">{{ t('home.lead') }}</p>
    </section>

    <section class="max-w-[1120px] mx-auto px-5 pb-20" aria-labelledby="home-games-title">
      <h2 id="home-games-title" class="mb-6 text-heading-md font-bold text-ink">
        {{ t('home.gamesTitle') }}
      </h2>

      <div class="grid gap-6 md:grid-cols-2">
        <GameCard
          :to="{ name: RouteNames.TANGRAM_LIST }"
          :title="t('home.tangram.title')"
          :description="t('home.tangram.desc')"
          :cta="t('home.tangram.cta')"
          art-class="bg-tan-3/40"
        >
          <template #art>
            <!-- 흩어진 일곱 조각 -->
            <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
              <g stroke="var(--color-ink)" stroke-width="2.5" stroke-linejoin="round">
                <polygon points="0,0 64,0 32,32" fill="var(--color-tan-1)" transform="translate(14,18) rotate(-10)" />
                <polygon points="0,0 32,32 0,64" fill="var(--color-tan-2)" transform="translate(176,14) rotate(12)" />
                <polygon points="32,0 32,32 0,32" fill="var(--color-tan-3)" transform="translate(88,16) rotate(24)" />
                <polygon points="16,0 16,32 0,16" fill="var(--color-tan-4)" transform="translate(128,70) rotate(-20)" />
                <polygon points="0,16 16,0 32,16 16,32" fill="var(--color-tan-5)" transform="translate(190,86) rotate(8)" />
                <polygon points="16,0 0,16 32,16" fill="var(--color-tan-6)" transform="translate(24,98) rotate(-8)" />
                <polygon points="0,16 16,0 48,0 32,16" fill="var(--color-tan-7)" transform="translate(70,96) rotate(5)" />
              </g>
            </svg>
          </template>
        </GameCard>

        <GameCard
          :to="{ name: RouteNames.MEMORY }"
          :title="t('home.memory.title')"
          :description="t('home.memory.desc')"
          :cta="t('home.memory.cta')"
          art-class="bg-sky-100"
        >
          <template #art>
            <!-- 뒤집힌 카드 몇 장 -->
            <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
              <g stroke="var(--color-ink)" stroke-width="2.5">
                <rect x="16" y="14" width="64" height="58" rx="12" fill="var(--color-primary)" />
                <rect x="88" y="14" width="64" height="58" rx="12" fill="#fff" />
                <rect x="160" y="14" width="64" height="58" rx="12" fill="var(--color-primary)" />
                <rect x="16" y="82" width="64" height="58" rx="12" fill="#fff" />
                <rect x="88" y="82" width="64" height="58" rx="12" fill="var(--color-primary)" />
                <rect x="160" y="82" width="64" height="58" rx="12" fill="#fff" />
              </g>
              <g fill="#fff" font-size="28" font-weight="800" text-anchor="middle" font-family="sans-serif">
                <text x="48" y="54">?</text>
                <text x="192" y="54">?</text>
                <text x="120" y="122">?</text>
              </g>
              <circle cx="120" cy="43" r="14" fill="var(--color-tan-1)" stroke="var(--color-ink)" stroke-width="2.5" />
              <polygon points="48,92 66,126 30,126" fill="var(--color-tan-5)" stroke="var(--color-ink)" stroke-width="2.5" stroke-linejoin="round" />
              <circle cx="192" cy="111" r="14" fill="var(--color-tan-1)" stroke="var(--color-ink)" stroke-width="2.5" />
            </svg>
          </template>
        </GameCard>
      </div>

      <p class="mt-8 text-center text-body-md text-ink-2">{{ t('home.more') }}</p>
    </section>
  </div>
</template>
