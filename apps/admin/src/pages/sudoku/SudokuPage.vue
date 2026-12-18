<script setup lang="ts">
import { ref } from 'vue'
import SudokuBatchTab from './SudokuBatchTab.vue'
import SudokuLevelsTab from './SudokuLevelsTab.vue'
import SudokuRankingsTab from './SudokuRankingsTab.vue'

const TABS = [
  { key: 'batch', label: '문제 생성' },
  { key: 'levels', label: '단계' },
  { key: 'rankings', label: '랭킹' },
] as const
type TabKey = (typeof TABS)[number]['key']

// 문제가 제때 만들어졌는지가 이 게임의 유일한 운영 거리라 맨 앞에 둔다
const active = ref<TabKey>('batch')
</script>

<template>
  <div class="p-6">
    <h1 class="text-heading-lg text-gray-900">스도쿠 관리</h1>
    <p class="mt-1 text-sm text-gray-500">
      문제는 사람이 만들지 않고 매일 자동으로 생성됩니다. 생성 현황 · 단계 · 랭킹을 관리합니다.
    </p>

    <div class="mt-6 flex gap-1 border-b border-gray-200" role="tablist">
      <button
        v-for="tab in TABS"
        :id="`sudoku-tab-${tab.key}`"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="active === tab.key"
        :aria-controls="`sudoku-panel-${tab.key}`"
        class="px-4 py-2 -mb-px text-sm font-medium border-b-2 transition-colors"
        :class="
          active === tab.key
            ? 'border-blue-600 text-blue-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'
        "
        @click="active = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <div
      :id="`sudoku-panel-${active}`"
      role="tabpanel"
      :aria-labelledby="`sudoku-tab-${active}`"
      class="pt-6"
    >
      <SudokuBatchTab v-if="active === 'batch'" />
      <SudokuLevelsTab v-else-if="active === 'levels'" />
      <SudokuRankingsTab v-else />
    </div>
  </div>
</template>
