<script setup lang="ts">
import { ref } from 'vue'
import MemoryThemesSection from './MemoryThemesSection.vue'
import MemoryLevelsSection from './MemoryLevelsSection.vue'

/** 노출 중인 카드 수 — 아래에서 이미지를 바꾸면 위 판 목록의 '부족' 표시도 바로 따라온다 */
const imageCount = ref<number | null>(null)
</script>

<template>
  <div class="p-6">
    <h1 class="text-heading-lg text-ink">카드게임 관리</h1>
    <p class="mt-1 text-sm text-ink-3">
      카드 뒤집기 게임의 판 크기 · 랭킹 · 테마별 카드를 관리합니다.
    </p>

    <MemoryLevelsSection class="mt-6" :image-count="imageCount" />
    <MemoryThemesSection
      class="mt-10 border-t border-line pt-8"
      @update:active-count="imageCount = $event"
    />
  </div>
</template>
