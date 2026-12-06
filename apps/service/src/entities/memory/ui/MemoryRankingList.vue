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

// 1~3위는 메달로 — 숫자만 보여 주는 것보다 한눈에 들어온다
const MEDALS = ['🥇', '🥈', '🥉']
</script>

<template>
  <p v-if="rankings.length === 0" class="py-8 text-center text-body-md text-neutral-500">
    {{ t('memory.ranking.empty') }}
  </p>
  <table v-else class="w-full border-collapse text-body-md">
    <caption class="sr-only">
      {{ t('memory.ranking.title') }}
    </caption>
    <thead>
      <tr class="text-ink-3 border-b border-line">
        <th scope="col" class="py-2 w-12 text-center font-medium">{{ t('memory.ranking.rank') }}</th>
        <th scope="col" class="py-2 text-left font-medium">{{ t('memory.ranking.nickname') }}</th>
        <th scope="col" class="py-2 text-right font-medium">{{ t('memory.ranking.time') }}</th>
        <th scope="col" class="py-2 text-right font-medium">{{ t('memory.ranking.moves') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="(row, i) in rankings"
        :key="row.id"
        class="border-b border-line"
        :class="highlightRank === i + 1 ? 'bg-amber-100 font-bold' : ''"
      >
        <td class="py-2.5 text-center tabular-nums">
          <span v-if="MEDALS[i]" aria-hidden="true">{{ MEDALS[i] }}</span>
          <span :class="MEDALS[i] ? 'sr-only' : ''">{{ i + 1 }}</span>
        </td>
        <td class="py-2.5 text-ink truncate max-w-[10ch]">{{ row.nickname }}</td>
        <td class="py-2.5 text-right tabular-nums">
          {{ t('memory.seconds', { value: formatElapsed(row.elapsed_ms) }) }}
        </td>
        <td class="py-2.5 text-right tabular-nums">{{ row.moves }}</td>
      </tr>
    </tbody>
  </table>
</template>
