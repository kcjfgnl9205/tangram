<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { GUIDE_ROUTE_NAME } from '@/pages/guide'
import { GAME_IDS } from '@/shared/config/games'
import { Icon } from '@/shared/ui'

const { t } = useI18n()

/**
 * 여기엔 **사이트 이용에 관한 공통 질문만** 둔다.
 * 게임별 질문은 각 게임 소개 페이지의 '자주 묻는 질문' 으로 옮겼다 —
 * 규칙·역사와 함께 읽어야 답이 되는 질문이 많아서다.
 */
const KEYS = ['signup', 'free', 'age', 'school'] as const
</script>

<template>
  <div class="mx-auto w-full max-w-[760px] px-5 pt-12 pb-20">
    <h1 class="text-heading-lg font-bold tracking-[-0.035em] text-ink">
      {{ t('faq.title') }}
    </h1>
    <p class="mt-2 text-body-md text-ink-3">{{ t('faq.lead') }}</p>

    <div class="mt-8 border-t border-line">
      <details v-for="key in KEYS" :key="key" class="group border-b border-line">
        <summary
          class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-body-md font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary [&::-webkit-details-marker]:hidden"
        >
          {{ t(`faq.common.${key}.q`) }}
          <Icon
            icon="plus-icon"
            class="h-4.5 w-4.5 shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-45"
          />
        </summary>
        <p class="pb-6 text-body-sm text-ink-2">{{ t(`faq.common.${key}.a`) }}</p>
      </details>
    </div>

    <!-- 게임별 질문을 찾아온 사람을 빈손으로 돌려보내지 않는다 -->
    <section class="mt-12 rounded-card bg-surface-sub px-6 py-6" aria-labelledby="faq-games">
      <h2 id="faq-games" class="text-body-lg font-bold text-ink">{{ t('faq.games.title') }}</h2>
      <p class="mt-1.5 text-body-sm text-ink-2">{{ t('faq.games.lead') }}</p>
      <ul class="mt-4 flex flex-wrap gap-2">
        <li v-for="game in GAME_IDS" :key="game">
          <RouterLink
            :to="{ name: GUIDE_ROUTE_NAME[game] }"
            class="inline-flex min-h-[34px] items-center rounded-full border border-line bg-surface px-3.5 text-body-sm font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {{ t(`guide.${game}.name`) }}
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>
