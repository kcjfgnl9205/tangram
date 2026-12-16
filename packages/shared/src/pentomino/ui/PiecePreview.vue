<script setup lang="ts">
import { computed } from 'vue'
import { getInitCoordinates, getInitFill, getPath, type PieceName } from '../lib'

/** 오른쪽 목록의 미리보기 — 캔버스와 같은 윤곽 좌표를 그대로 쓴다 */
interface Props {
  piece: PieceName
}
const props = defineProps<Props>()

const SIZE = 10
const PAD = 2

const coordinates = computed(() => getInitCoordinates(props.piece, SIZE))
const box = computed(() => {
  const xs = coordinates.value.map(([x]) => x as number)
  const ys = coordinates.value.map(([, y]) => y as number)
  const width = Math.max(...xs) - Math.min(...xs)
  const height = Math.max(...ys) - Math.min(...ys)
  // 조각마다 크기가 달라도 같은 자리를 차지하도록 가장 긴 조각(I, 5칸) 기준으로 맞춘다
  const span = SIZE * 5 + PAD * 2
  return { viewBox: `${-span / 2} ${-span / 2} ${span} ${span}`, width, height }
})
</script>

<template>
  <svg :viewBox="box.viewBox" class="h-10 w-10" aria-hidden="true">
    <path :d="getPath(coordinates)" :fill="getInitFill(piece)" />
  </svg>
</template>
