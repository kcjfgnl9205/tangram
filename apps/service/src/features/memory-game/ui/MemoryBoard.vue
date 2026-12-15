<script setup lang="ts">
import { computed, onBeforeUnmount, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatElapsed, pairsOf } from '@/entities/memory'
import { Button, Loading, useGameStatus } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import { useMemoryGame } from '../model/useMemoryGame'
import MemoryCard from './MemoryCard.vue'
import MemoryResultModal from './MemoryResultModal.vue'

interface Props {
  levelId: number
  /** 세로 칸 수 */
  rowCount: number
  /** 가로 칸 수 */
  colCount: number
  images: string[]
  backImage: string | null
}
const props = defineProps<Props>()
const emit = defineEmits<{ retry: []; exit: [] }>()

const { t } = useI18n()
const game = useMemoryGame({
  levelId: props.levelId,
  pairs: pairsOf(props.rowCount, props.colCount),
  images: props.images,
})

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

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${props.colCount}, minmax(0, 1fr))`,
}))

// 칸이 많을수록 간격을 줄여 모바일에서도 카드가 너무 작아지지 않게 한다
const gapClass = computed(() => (Math.max(props.rowCount, props.colCount) >= 8 ? 'gap-2' : 'gap-3'))

// 카드가 정사각이라 판의 높이는 폭 × (세로칸÷가로칸) 이다.
// 빼는 10rem = 헤더 4rem + 상태 줄 3rem + 무대 아래 여백 2rem + 여유.
const boardStyle = computed(() => ({
  width: `min(100%, 820px, calc((100dvh - 10rem) * ${props.colCount} / ${props.rowCount}))`,
}))

// 시간·시도는 무대 상태 줄(GameLayout)이 그린다 — 판과 함께 흐르지 않는다
const setStatus = useGameStatus()
watchEffect(() => {
  setStatus([
    {
      key: 'time',
      label: t('memory.stat.time'),
      value: t('memory.seconds', { value: formatElapsed(game.elapsedMs.value) }),
    },
    { key: 'moves', label: t('memory.stat.moves'), value: String(game.moves.value) },
  ])
})
</script>

<template>
  <!-- 폭은 화면 폭과 남은 높이 중 작은 쪽에 맞춘다 — 세로로 스크롤하지 않고 판 전체가 보이게 -->
  <div class="mx-auto min-w-[min(100%,320px)]" :style="boardStyle">
    <div class="grid" :class="gapClass" :style="gridStyle">
      <MemoryCard
        v-for="(card, i) in game.cards.value"
        :key="i"
        :card="card"
        :number="i + 1"
        :back-image="backImage"
        @flip="game.flip(i)"
      />
    </div>

    <div v-if="game.status.value === 'finished'" class="mt-4 flex flex-wrap justify-center gap-2">
      <Loading v-if="!game.result.value" size="sm" />
      <template v-else>
        <Button variant="btn-blue" class="h-10" @click="openResult">
          {{ t('memory.result.view') }}
        </Button>
        <Button variant="btn-default" class="h-10" @click="$emit('retry')">
          {{ t('memory.result.retry') }}
        </Button>
        <Button variant="btn-default" class="h-10" @click="$emit('exit')">
          {{ t('memory.result.levels') }}
        </Button>
      </template>
    </div>
  </div>
</template>
