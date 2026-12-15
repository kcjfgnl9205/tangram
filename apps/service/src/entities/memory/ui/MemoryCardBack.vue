<script setup lang="ts">
import { getMemoryImageUrl } from '../lib/deck'

/** 카드 뒷면 — 실제 카드와 시작 전 자리표시가 같은 그림을 쓰도록 한 곳에 둔다 */
interface Props {
  backImage: string | null
}
defineProps<Props>()
</script>

<template>
  <span
    class="grid h-full w-full place-items-center overflow-hidden rounded-xl border border-primary bg-primary shadow-sm"
  >
    <img
      v-if="backImage"
      :src="getMemoryImageUrl(backImage)"
      alt=""
      class="h-full w-full object-cover"
      draggable="false"
    />
    <span v-else class="text-heading-md font-extrabold text-white" aria-hidden="true">?</span>
  </span>
</template>
