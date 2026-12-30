<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { GAME_IDS } from '@/shared/config/games'
import { GUIDE_ROUTE_NAME } from '../index'

const { t } = useI18n()
</script>

<template>
  <div class="mx-auto w-full max-w-[760px] px-5 pt-12 pb-20">
    <h1 class="text-heading-lg font-bold tracking-[-0.035em] text-ink">
      {{ t('guide.index.title') }}
    </h1>
    <p class="mt-2 text-body-md text-ink-3">{{ t('guide.index.lead') }}</p>

    <ul class="mt-8 flex flex-col gap-3">
      <li v-for="game in GAME_IDS" :key="game">
        <RouterLink
          :to="{ name: GUIDE_ROUTE_NAME[game] }"
          class="block rounded-card border border-line bg-surface px-5 py-5 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <p class="text-body-lg font-bold text-ink">{{ t(`guide.${game}.name`) }}</p>
          <p class="mt-1.5 text-body-sm leading-relaxed text-ink-2">
            {{ t(`guide.${game}.lead`) }}
          </p>
          <span class="mt-3 inline-block text-body-sm font-semibold text-primary">
            {{ t('guide.index.readMore') }} &rsaquo;
          </span>
        </RouterLink>
      </li>
    </ul>
  </div>
</template>
