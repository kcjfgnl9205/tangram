<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { formatElapsed } from '../lib/deck'
import type { MemoryRanking } from '@/shared/types'

interface Props {
  rankings: MemoryRanking[]
  /** 방금 등록한 순위를 강조 */
  highlightRank?: number | null
}
const { highlightRank = null } = defineProps<Props>()
const { t } = useI18n()

// 1~3위는 배지 색으로 구분한다
const BADGE = [
  'bg-amber-400 text-white font-semibold',
  'bg-neutral-300 text-white font-semibold',
  'bg-orange-300 text-white font-semibold',
]
</script>

<template>
  <p v-if="rankings.length === 0" class="py-8 text-center text-body-sm text-ink-3">
    {{ t('memory.ranking.empty') }}
  </p>
  <table v-else class="w-full border-collapse text-body-sm">
    <caption class="sr-only">
      {{
        t('memory.ranking.title')
      }}
    </caption>
    <thead>
      <tr class="border-b border-line text-ink-3">
        <th scope="col" class="w-12 py-2 text-center font-medium">
          {{ t('memory.ranking.rank') }}
        </th>
        <th scope="col" class="py-2 text-left font-medium">{{ t('memory.ranking.nickname') }}</th>
        <th scope="col" class="py-2 text-right font-medium">{{ t('memory.ranking.time') }}</th>
        <th scope="col" class="py-2 text-right font-medium">{{ t('memory.ranking.moves') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="(row, i) in rankings"
        :key="row.id"
        class="border-b border-line last:border-b-0"
        :class="highlightRank === i + 1 ? 'bg-primary/5 font-semibold' : ''"
      >
        <td class="py-2 text-center">
          <!-- 1~3위는 색 배지로 — 이모지 대신 면 색으로 구분한다 -->
          <span
            class="inline-grid h-7 w-7 place-items-center rounded-full tabular-nums"
            :class="BADGE[i] ?? 'text-ink-3'"
          >
            {{ i + 1 }}
          </span>
        </td>
        <td class="max-w-[10ch] truncate py-2 text-ink">{{ row.nickname }}</td>
        <td class="py-2 text-right text-ink-2 tabular-nums">
          {{ t('memory.seconds', { value: formatElapsed(row.elapsed_ms) }) }}
        </td>
        <td class="py-2 text-right text-ink-2 tabular-nums">{{ row.moves }}</td>
      </tr>
    </tbody>
  </table>
</template>
