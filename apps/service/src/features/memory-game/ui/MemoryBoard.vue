<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatElapsed } from '@/entities/memory'
import { Button, Loading } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import { useMemoryGame } from '../model/useMemoryGame'
import MemoryCard from './MemoryCard.vue'
import MemoryResultModal from './MemoryResultModal.vue'

interface Props {
  levelId: number
  size: number
  images: string[]
  backImage: string | null
}
const props = defineProps<Props>()
const emit = defineEmits<{ retry: []; exit: [] }>()

const { t } = useI18n()
const game = useMemoryGame({ levelId: props.levelId, size: props.size, images: props.images })

const modalStore = useModalStore()

// 서버가 시간을 확정해 결과가 오면 모달을 띄운다. 닫아도 아래 '결과 보기' 로 다시 열 수 있다
function openResult() {
  const result = game.result.value
  if (!result) return
  modalStore.onOpen(
    MemoryResultModal,
    {
      result,
      moves: game.moves.value,
      levelId: props.levelId,
      registeredRank: game.submittedRank.value,
      submit: game.submit,
      onRetry: () => emit('retry'),
      onExit: () => emit('exit'),
    },
    { transition: 'up' },
  )
}
watch(game.result, openResult)

// 결과 모달이 열린 채 화면을 떠나면(뒤로 가기 등) 모달만 남지 않게 닫는다
onBeforeUnmount(() => {
  if (modalStore.modals.some((m) => m.visible && m.component === MemoryResultModal)) {
    modalStore.onClose()
  }
})

const gridStyle = computed(() => ({ gridTemplateColumns: `repeat(${props.size}, minmax(0, 1fr))` }))
// 칸이 많을수록 간격을 줄여 모바일에서도 카드가 너무 작아지지 않게 한다
const gapClass = computed(() => (props.size >= 8 ? 'gap-1' : 'gap-2'))
</script>

<template>
  <!-- 폭은 화면 폭과 남은 높이 중 작은 쪽에 맞춘다 — 세로로 스크롤하지 않고 판 전체가 보이게 -->
  <div class="mx-auto w-[min(100%,calc(100dvh-19rem))] min-w-[min(100%,340px)] max-w-[820px]">
    <div class="flex items-center justify-between gap-2 mb-4 text-body-md text-neutral-600">
      <span class="px-4 py-2 rounded-full bg-white shadow-sm font-medium">
        <span aria-hidden="true">⏱</span> {{ t('memory.stat.time') }}
        <strong class="ml-1 text-neutral-800 tabular-nums">
          {{ t('memory.seconds', { value: formatElapsed(game.elapsedMs.value) }) }}
        </strong>
      </span>
      <span class="px-4 py-2 rounded-full bg-white shadow-sm font-medium">
        <span aria-hidden="true">👆</span> {{ t('memory.stat.moves') }}
        <strong class="ml-1 text-neutral-800 tabular-nums">{{ game.moves.value }}</strong>
      </span>
    </div>

    <div
      class="grid p-3 rounded-3xl bg-white/70 border-2 border-white shadow-sm"
      :class="gapClass"
      :style="gridStyle"
    >
      <MemoryCard
        v-for="(card, i) in game.cards.value"
        :key="i"
        :card="card"
        :number="i + 1"
        :back-image="backImage"
        @flip="game.flip(i)"
      />
    </div>

    <p
      v-if="game.status.value === 'preview' || game.status.value === 'ready'"
      class="mt-5 mx-auto w-fit px-5 py-2.5 rounded-full bg-amber-100 text-center text-body-md font-bold text-amber-800"
      role="status"
    >
      {{ game.status.value === 'preview' ? t('memory.previewHint') : t('memory.hint') }}
    </p>

    <div v-if="game.status.value === 'finished'" class="mt-6 flex flex-wrap justify-center gap-2">
      <Loading v-if="!game.result.value" size="sm" />
      <template v-else>
        <Button variant="btn-blue" class="min-h-12 px-6 text-body-md font-bold" @click="openResult">{{ t('memory.result.view') }}</Button>
        <Button variant="btn-default" @click="$emit('retry')">{{ t('memory.result.retry') }}</Button>
        <Button variant="btn-default" @click="$emit('exit')">{{ t('memory.result.levels') }}</Button>
      </template>
    </div>
    <div v-else class="mt-4 text-center">
      <button
        type="button"
        class="min-h-11 px-4 text-body-md text-neutral-500 underline hover:text-neutral-700"
        @click="$emit('exit')"
      >
        {{ t('memory.exit') }}
      </button>
    </div>
  </div>
</template>
