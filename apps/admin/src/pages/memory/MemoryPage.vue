<script setup lang="ts">
import { ref } from 'vue'
import MemoryImagesTab from './MemoryImagesTab.vue'
import MemoryLevelsTab from './MemoryLevelsTab.vue'
import MemoryRankingsTab from './MemoryRankingsTab.vue'

const TABS = [
  { key: 'images', label: '카드 이미지' },
  { key: 'levels', label: '판 크기' },
  { key: 'rankings', label: '랭킹' },
] as const
type TabKey = (typeof TABS)[number]['key']

const active = ref<TabKey>('images')
</script>

<template>
  <div class="p-6">
    <h1 class="text-heading-lg text-gray-900">카드게임 관리</h1>
    <p class="mt-1 text-sm text-gray-500">
      카드 뒤집기 게임의 이미지 · 판 크기 · 랭킹을 관리합니다.
    </p>

    <div class="mt-6 flex gap-1 border-b border-gray-200" role="tablist">
      <button
        v-for="tab in TABS"
        :id="`memory-tab-${tab.key}`"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="active === tab.key"
        :aria-controls="`memory-panel-${tab.key}`"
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
      :id="`memory-panel-${active}`"
      role="tabpanel"
      :aria-labelledby="`memory-tab-${active}`"
      class="pt-6"
    >
      <MemoryImagesTab v-if="active === 'images'" />
      <MemoryLevelsTab v-else-if="active === 'levels'" />
      <MemoryRankingsTab v-else />
    </div>
  </div>
</template>
