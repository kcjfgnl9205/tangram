<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouteNames } from '@/app/router/router-name'
import { Button } from '@/shared/ui'
import type { GuideGame } from '../index'

interface Props {
  game: GuideGame
}
const props = defineProps<Props>()

const { t } = useI18n()

/** '게임하러 가기' 가 가는 곳 — 도안이 있는 게임은 목록으로 보낸다 */
const PLAY_ROUTE: Record<GuideGame, RouteNames> = {
  tangram: RouteNames.TANGRAM_LIST,
  pentomino: RouteNames.PENTOMINO_LIST,
  memory: RouteNames.MEMORY,
  sequence: RouteNames.SEQUENCE,
  sliding: RouteNames.SLIDING,
  sudoku: RouteNames.SUDOKU,
}

/**
 * 꼭지마다 문단이 몇 개인지. 늘리려면 여기 숫자와 locales 의 키를 함께 올린다.
 */
const COUNTS = { intro: 2, steps: 5, history: 3, tips: 4 } as const

/**
 * 질문 수만 게임마다 다르다 — 자주 묻는 질문 페이지에 흩어져 있던 게임별 질문을
 * 이쪽으로 옮기면서 칠교놀이·카드 뒤집기가 두 개씩 늘었다.
 */
const FAQ_COUNT: Record<GuideGame, number> = {
  tangram: 6,
  pentomino: 4,
  memory: 6,
  sequence: 4,
  sliding: 4,
  sudoku: 4,
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

const base = computed(() => `guide.${props.game}`)
const playTo = computed(() => ({ name: PLAY_ROUTE[props.game] }))
</script>

<template>
  <article class="mx-auto w-full max-w-[760px] px-5 pt-12 pb-20">
    <!-- ───────── 머리말 ───────── -->
    <header>
      <h1 class="text-heading-lg font-bold tracking-[-0.035em] text-ink">
        {{ t(`${base}.title`) }}
      </h1>
      <p class="mt-3 text-body-lg text-ink-2">{{ t(`${base}.lead`) }}</p>
      <RouterLink :to="playTo" class="mt-6 inline-block">
        <Button variant="btn-blue" class="h-11 px-6">
          {{ t('guide.play') }}
        </Button>
      </RouterLink>
    </header>

    <!-- ───────── 소개 ───────── -->
    <section class="mt-12" aria-labelledby="guide-about">
      <h2 id="guide-about" class="text-heading-sm font-bold text-ink">
        {{ t('guide.section.about') }}
      </h2>
      <p
        v-for="i in range(COUNTS.intro)"
        :key="i"
        class="mt-3 text-body-md leading-relaxed text-ink-2"
      >
        {{ t(`${base}.intro.${i}`) }}
      </p>
    </section>

    <!-- ───────── 게임 방법 ───────── -->
    <section class="mt-12" aria-labelledby="guide-how">
      <h2 id="guide-how" class="text-heading-sm font-bold text-ink">
        {{ t('guide.section.howTo') }}
      </h2>
      <ol class="mt-4 flex flex-col gap-3">
        <li v-for="i in range(COUNTS.steps)" :key="i" class="flex gap-3">
          <span
            class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-body-xs font-semibold text-primary tabular-nums"
          >
            {{ i }}
          </span>
          <span class="text-body-md leading-relaxed text-ink">{{ t(`${base}.steps.${i}`) }}</span>
        </li>
      </ol>
    </section>

    <!-- ───────── 역사 ───────── -->
    <section class="mt-12" aria-labelledby="guide-history">
      <h2 id="guide-history" class="text-heading-sm font-bold text-ink">
        {{ t('guide.section.history') }}
      </h2>
      <p
        v-for="i in range(COUNTS.history)"
        :key="i"
        class="mt-3 text-body-md leading-relaxed text-ink-2"
      >
        {{ t(`${base}.history.${i}`) }}
      </p>
    </section>

    <!-- ───────── 요령 ───────── -->
    <section class="mt-12" aria-labelledby="guide-tips">
      <h2 id="guide-tips" class="text-heading-sm font-bold text-ink">
        {{ t('guide.section.tips') }}
      </h2>
      <ul class="mt-4 flex flex-col gap-3">
        <li v-for="i in range(COUNTS.tips)" :key="i" class="flex gap-3">
          <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
          <span class="text-body-md leading-relaxed text-ink">{{ t(`${base}.tips.${i}`) }}</span>
        </li>
      </ul>
    </section>

    <!-- ───────── 자주 묻는 질문 ───────── -->
    <section class="mt-12" aria-labelledby="guide-faq">
      <h2 id="guide-faq" class="text-heading-sm font-bold text-ink">
        {{ t('guide.section.faq') }}
      </h2>
      <dl class="mt-4 flex flex-col gap-5">
        <div v-for="i in range(FAQ_COUNT[game])" :key="i">
          <dt class="text-body-md font-semibold text-ink">{{ t(`${base}.faq.${i}.q`) }}</dt>
          <dd class="mt-1.5 text-body-md leading-relaxed text-ink-2">
            {{ t(`${base}.faq.${i}.a`) }}
          </dd>
        </div>
      </dl>
    </section>

    <!-- ───────── 마무리 — 다 읽고 나면 바로 들어갈 수 있게 ───────── -->
    <div class="mt-14 rounded-card bg-surface-sub px-6 py-7 text-center">
      <p class="text-body-lg font-semibold text-ink">{{ t(`${base}.cta`) }}</p>
      <RouterLink :to="playTo" class="mt-4 inline-block">
        <Button variant="btn-blue" class="h-11 px-6">
          {{ t('guide.play') }}
        </Button>
      </RouterLink>
    </div>
  </article>
</template>
