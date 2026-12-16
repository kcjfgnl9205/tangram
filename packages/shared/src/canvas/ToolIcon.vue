<script setup lang="ts">
import { TOOL_ICON_CIRCLE, TOOL_ICON_RING } from './icons'

/**
 * 캔버스 툴바 아이콘 — 칠교놀이 아이콘(`horizontal-flip-icon.vue` 등)과 같은 마크업이다.
 * 색만 밖에서 받는다. 어드민에는 테마 전환이 없어 고정색을 넘긴다.
 */
interface Props {
  /** 글리프 경로 */
  d: string
  color?: string
}
withDefaults(defineProps<Props>(), { color: 'var(--theme-outline)' })
</script>

<template>
  <path :d="TOOL_ICON_CIRCLE" :fill="color" />
  <path :d="TOOL_ICON_RING" stroke="white" stroke-width="4" fill="transparent" />
  <path :d="d" fill="white" />
</template>
