<script setup lang="ts">
import { ref } from 'vue'
import SlidingCalendarTab from './SlidingCalendarTab.vue'
import SlidingImagesTab from './SlidingImagesTab.vue'
import SlidingLevelsTab from './SlidingLevelsTab.vue'

const TABS = [
  { key: 'calendar', label: '오늘의 이미지' },
  { key: 'images', label: '퍼즐 그림' },
  { key: 'levels', label: '판 크기' },
] as const
type TabKey = (typeof TABS)[number]['key']

const active = ref<TabKey>('calendar')
</script>

<template>
  <div class="p-6">
    <h1 class="text-heading-lg text-gray-900">그림 맞추기 관리</h1>
    <p class="mt-1 text-sm text-gray-500">
      날짜별 오늘의 이미지와 슬라이딩 퍼즐의 그림 · 판 크기를 관리합니다. 랭킹은 '퍼즐 그림' 탭의 각
      그림에서 봅니다 — 그림마다 따로 세기 때문입니다.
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
      <SlidingLevelsTab v-else />
    </div>
  </div>
</template>
