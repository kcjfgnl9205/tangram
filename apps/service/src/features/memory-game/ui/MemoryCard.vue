<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { getMemoryImageUrl, type MemoryCardData } from '@/entities/memory'

interface Props {
  card: MemoryCardData
  /** 접근성 이름에 쓰는 1부터의 번호 */
  number: number
  backImage: string | null
}
const props = defineProps<Props>()
defineEmits<{ flip: [] }>()

const { t } = useI18n()

const label = computed(() => {
  if (props.card.matched) return t('memory.card.matched', { n: props.number })
  if (props.card.flipped) return t('memory.card.open', { n: props.number })
  return t('memory.card.closed', { n: props.number })
})
const isOpen = computed(() => props.card.flipped || props.card.matched)
</script>

<template>
  <!-- 앞뒤 면을 겹쳐 두고 부모를 회전시킨다 — transform 만 움직여 레이아웃이 흔들리지 않는다 -->
  <button
    type="button"
    class="relative aspect-square w-full perspective-midrange rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
    :aria-label="label"
    :aria-disabled="isOpen"
    @click="$emit('flip')"
  >
    <span
      class="absolute inset-0 transform-3d transition-transform duration-300"
      :class="isOpen ? 'rotate-y-180' : ''"
    >
      <span
        class="absolute inset-0 grid place-items-center overflow-hidden rounded-2xl border-[3px] border-white bg-gradient-to-br from-sky-400 to-indigo-500 shadow-md backface-hidden"
      >
        <img
          v-if="backImage"
          :src="getMemoryImageUrl(backImage)"
          alt=""
          class="w-full h-full object-cover"
          draggable="false"
        />
        <span v-else class="text-heading-md font-extrabold text-white/90" aria-hidden="true">?</span>
      </span>
      <span
        class="absolute inset-0 overflow-hidden rounded-2xl border-[3px] bg-white shadow-md backface-hidden rotate-y-180 transition-colors duration-150"
        :class="card.matched ? 'border-emerald-400 bg-emerald-50' : 'border-amber-300'"
      >
        <img
          :src="getMemoryImageUrl(card.image)"
          alt=""
          class="w-full h-full object-contain p-1.5"
          draggable="false"
          decoding="async"
        />
      </span>
    </span>
  </button>
</template>
