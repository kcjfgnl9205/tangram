<script setup lang="ts">
import { ref } from 'vue'
import SlidingCalendarTab from './SlidingCalendarTab.vue'
import SlidingImagesTab from './SlidingImagesTab.vue'
import SlidingLevelsTab from './SlidingLevelsTab.vue'
import SlidingRankingsTab from './SlidingRankingsTab.vue'

const TABS = [
  { key: 'calendar', label: '오늘의 이미지' },
  { key: 'images', label: '퍼즐 그림' },
  { key: 'levels', label: '판 크기' },
  { key: 'rankings', label: '랭킹' },
] as const
type TabKey = (typeof TABS)[number]['key']

const active = ref<TabKey>('calendar')
</script>

<template>
  <div class="p-6">
    <h1 class="text-heading-lg text-gray-900">그림 맞추기 관리</h1>
    <p class="mt-1 text-sm text-gray-500">
      날짜별 오늘의 이미지와 슬라이딩 퍼즐의 그림 · 판 크기 · 랭킹을 관리합니다.
    </p>

    <div class="mt-6 flex gap-1 border-b border-gray-200" role="tablist">
      <button
        v-for="tab in TABS"
        :id="`sliding-tab-${tab.key}`"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="active === tab.key"
        :aria-controls="`sliding-panel-${tab.key}`"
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
      :id="`sliding-panel-${active}`"
      role="tabpanel"
      :aria-labelledby="`sliding-tab-${active}`"
      class="pt-6"
    >
      <SlidingCalendarTab v-if="active === 'calendar'" />
      <SlidingImagesTab v-else-if="active === 'images'" />
      <SlidingLevelsTab v-else-if="active === 'levels'" />
      <SlidingRankingsTab v-else />
    </div>
  </div>
</template>
