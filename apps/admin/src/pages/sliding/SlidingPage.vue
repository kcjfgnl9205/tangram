<script setup lang="ts">
import SlidingImagesSection from './SlidingImagesSection.vue'
import SlidingLevelsSection from './SlidingLevelsSection.vue'
</script>

<template>
  <div class="p-6">
    <h1 class="text-heading-lg text-ink">그림 맞추기 관리</h1>
    <p class="mt-1 text-sm text-ink-3">슬라이딩 퍼즐의 판 크기 · 랭킹 · 그림을 관리합니다.</p>

    <SlidingLevelsSection class="mt-6" />
    <SlidingImagesSection class="mt-10 border-t border-line pt-8" />
  </div>
</template>
