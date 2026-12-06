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
  'bg-tan-3 border-2 border-ink font-extrabold',
  'bg-neutral-200 border-2 border-ink font-bold',
  'bg-orange-300 border-2 border-ink font-bold',
]
</script>

<template>
  <p v-if="rankings.length === 0" class="py-8 text-center text-body-md text-ink-2">
    {{ t('memory.ranking.empty') }}
  </p>
  <table v-else class="w-full border-collapse text-body-md">
    <caption class="sr-only">
      {{ t('memory.ranking.title') }}
    </caption>
    <thead>
      <tr class="text-ink-2 border-b-2 border-ink">
        <th scope="col" class="py-2 w-14 text-center font-bold">{{ t('memory.ranking.rank') }}</th>
        <th scope="col" class="py-2 text-left font-bold">{{ t('memory.ranking.nickname') }}</th>
        <th scope="col" class="py-2 text-right font-bold">{{ t('memory.ranking.time') }}</th>
        <th scope="col" class="py-2 text-right font-bold">{{ t('memory.ranking.moves') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="(row, i) in rankings"
        :key="row.id"
        class="border-b border-line"
        :class="highlightRank === i + 1 ? 'bg-tan-3/40 font-bold' : ''"
      >
        <td class="py-2 text-center">
          <!-- 1~3위는 색 배지로 — 이모지 대신 면 색으로 구분한다 -->
          <span
            class="inline-grid place-items-center w-8 h-8 rounded-full tabular-nums"
            :class="BADGE[i] ?? ''"
          >
            {{ i + 1 }}
          </span>
        </td>
        <td class="py-2 text-ink truncate max-w-[10ch]">{{ row.nickname }}</td>
        <td class="py-2 text-right tabular-nums">
          {{ t('memory.seconds', { value: formatElapsed(row.elapsed_ms) }) }}
        </td>
        <td class="py-2 text-right tabular-nums">{{ row.moves }}</td>
      </tr>
    </tbody>
  </table>
</template>
