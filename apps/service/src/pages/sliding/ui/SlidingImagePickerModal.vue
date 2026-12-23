<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { getSlidingImageUrl } from '@/entities/sliding'
import { ModalHeader } from '@/shared/ui'
import type { SlidingImage } from '@/shared/types'

/**
 * 그림 고르기 — 패널에 썸네일을 늘어놓으면 한 칸이 너무 작아 무슨 그림인지 보이지 않는다.
 * 모달에서 크게 펼쳐 고르고, 고르는 즉시 닫는다(확인 버튼을 한 번 더 누를 일이 아니다).
 */
interface Props {
  images: SlidingImage[]
  selectedId: number | null
}
const props = defineProps<Props>()
const emit = defineEmits<{ close: []; select: [id: number] }>()

const { t } = useI18n()

/** 그림에는 이름이 없다 — 스크린리더가 읽을 것이 필요해 목록 차례로 번호를 붙인다 */
const labelOf = (image: SlidingImage) =>
  t('sliding.image.option', { number: props.images.indexOf(image) + 1 })

function pick(id: number) {
  emit('select', id)
  emit('close')
}
</script>

<template>
  <div
    class="flex max-h-[85dvh] w-[min(92vw,560px)] flex-col overflow-hidden rounded-panel bg-white shadow-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="sliding-picker-title"
  >
    <ModalHeader
      :title="t('sliding.image.title')"
      title-id="sliding-picker-title"
      @close="emit('close')"
    />

    <ul class="grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-y-auto p-5 sm:grid-cols-3">
      <li v-for="image in images" :key="image.id">
        <button
          type="button"
          class="block w-full cursor-pointer overflow-hidden rounded-card border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :class="
            image.id === selectedId
              ? 'border-primary'
              : 'border-transparent hover:border-line-strong'
          "
          :aria-pressed="image.id === selectedId"
          :aria-label="labelOf(image)"
          @click="pick(image.id)"
        >
          <img
            :src="getSlidingImageUrl(image.thumbnail_url)"
            alt=""
            loading="lazy"
            class="aspect-square w-full object-cover"
          />
        </button>
      </li>
    </ul>
  </div>
</template>
