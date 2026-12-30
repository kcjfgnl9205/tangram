<script setup lang="ts">
import type { Component } from 'vue'
import { useI18n } from 'vue-i18n'
import { GameCard } from '@/widgets/game-card'
import TangramArt from './art/TangramArt.vue'
import PentominoArt from './art/PentominoArt.vue'
import SlidingArt from './art/SlidingArt.vue'
import MemoryArt from './art/MemoryArt.vue'
import SequenceArt from './art/SequenceArt.vue'
import SudokuArt from './art/SudokuArt.vue'
import { GAME_CATEGORIES, type GameId } from '@/shared/config/games'

const { t } = useI18n()

const ART: Record<GameId, Component> = {
  tangram: TangramArt,
  pentomino: PentominoArt,
  memory: MemoryArt,
  sequence: SequenceArt,
  sliding: SlidingArt,
  sudoku: SudokuArt,
}

/** '동작 줄이기' 를 켠 사용자에게는 부드러운 스크롤도 멀미라서 즉시 이동한다 */
const scrollTo = (id: string) => {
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
          v-for="c in GAME_CATEGORIES"
          :key="c.id"
          type="button"
          class="cursor-pointer rounded-full border border-line bg-surface px-4 py-2 text-body-sm font-semibold text-ink-2 transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          @click="scrollTo(c.id)"
        >
          {{ t(`home.categories.${c.id}.title`) }}
        </button>
      </nav>

      <div class="flex flex-col gap-14">
        <section
          v-for="c in GAME_CATEGORIES"
          :id="`home-cat-${c.id}`"
          :key="c.id"
          class="scroll-mt-24"
          :aria-labelledby="`home-cat-${c.id}-title`"
        >
          <h3
            :id="`home-cat-${c.id}-title`"
            class="text-heading-sm font-bold tracking-[-0.03em] text-ink"
          >
            {{ t(`home.categories.${c.id}.title`) }}
          </h3>
          <p class="mt-1 text-body-md text-ink-3">{{ t(`home.categories.${c.id}.desc`) }}</p>
          <div class="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <GameCard
              v-for="game in c.games"
              :key="game.id"
              :to="{ name: game.route }"
              :title="t(`home.${game.id}.title`)"
              :description="t(`home.${game.id}.desc`)"
              :cta="t(`home.${game.id}.cta`)"
              art-class="bg-surface-sub"
            >
              <template #art>
                <component :is="ART[game.id]" />
              </template>
            </GameCard>
          </div>
        </section>
      </div>

      <p class="mt-8 text-center text-body-md text-ink-3">{{ t('home.more') }}</p>
    </section>
  </div>
</template>
