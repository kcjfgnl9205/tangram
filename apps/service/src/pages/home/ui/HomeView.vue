<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { GameCard } from '@/widgets/game-card'
import TangramArt from './art/TangramArt.vue'
import PentominoArt from './art/PentominoArt.vue'
import SlidingArt from './art/SlidingArt.vue'
import MemoryArt from './art/MemoryArt.vue'
import SequenceArt from './art/SequenceArt.vue'
import SudokuArt from './art/SudokuArt.vue'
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
                <TangramArt />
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
                <PentominoArt />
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
                <SlidingArt />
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
                <MemoryArt />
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
                <SequenceArt />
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
                <SudokuArt />
              </template>
            </GameCard>
          </div>
        </section>
      </div>

      <p class="mt-8 text-center text-body-md text-ink-3">{{ t('home.more') }}</p>
    </section>
  </div>
</template>
