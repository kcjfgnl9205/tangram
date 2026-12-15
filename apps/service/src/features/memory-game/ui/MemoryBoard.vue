<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatElapsed, pairsOf } from '@/entities/memory'
import { Loading } from '@/shared/ui'
import { soundMuted, toggleSoundMuted } from '@/shared/lib'
import { useModalStore } from '@/shared/stores/modal.store'
import { useMemoryGame } from '../model/useMemoryGame'
import MemoryCard from './MemoryCard.vue'
import { kid } from '../lib/kidStyle'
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
// 가로로 긴 판(2×6)은 넓게, 세로로 긴 판(6×2)은 좁게 잡아야 세로 스크롤이 생기지 않는다.
const boardStyle = computed(() => ({
  width: `min(100%, 820px, calc((100dvh - 19rem) * ${props.colCount} / ${props.rowCount}))`,
}))
</script>

<template>
  <!-- 폭은 화면 폭과 남은 높이 중 작은 쪽에 맞춘다 — 세로로 스크롤하지 않고 판 전체가 보이게 -->
  <div class="mx-auto min-w-[min(100%,340px)]" :style="boardStyle">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
      <!-- 끝난 뒤에는 아래 버튼 줄에 '판 고르기' 가 있으니 중복해서 두지 않는다 -->
      <button
        v-if="game.status.value !== 'finished'"
        type="button"
        class="min-h-10 cursor-pointer rounded-full border-2 border-ink bg-white px-4 text-body-md font-bold text-ink transition-transform duration-150 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        @click="$emit('exit')"
      >
        {{ t('memory.leave') }}
      </button>
      <span v-else />
      <div class="flex gap-2">
        <!-- 라벨은 누르면 일어날 동작을 말한다 — 아이콘만으로는 켜짐/꺼짐이 헷갈린다 -->
        <button
          type="button"
          :class="[
            kid.pill,
            'cursor-pointer transition-transform duration-150 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
          ]"
          :aria-label="soundMuted ? t('memory.sound.on') : t('memory.sound.off')"
          :title="soundMuted ? t('memory.sound.on') : t('memory.sound.off')"
          @click="toggleSoundMuted"
        >
          <span aria-hidden="true">{{ soundMuted ? '🔇' : '🔊' }}</span>
        </button>
        <span :class="kid.pill">
          {{ t('memory.stat.time') }}
          <strong class="ml-1 tabular-nums">
            {{ t('memory.seconds', { value: formatElapsed(game.elapsedMs.value) }) }}
          </strong>
        </span>
        <span :class="kid.pill">
          {{ t('memory.stat.moves') }}
          <strong class="ml-1 tabular-nums">{{ game.moves.value }}</strong>
        </span>
      </div>
    </div>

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

    <p
      v-if="game.status.value === 'preview' || game.status.value === 'ready'"
      class="mt-6 mx-auto w-fit rounded-full border-2 border-ink bg-tan-3 px-5 py-2 text-center text-body-md font-bold text-ink"
      role="status"
    >
      {{ game.status.value === 'preview' ? t('memory.previewHint') : t('memory.hint') }}
    </p>

    <div v-if="game.status.value === 'finished'" class="mt-6 flex flex-wrap justify-center gap-3">
      <Loading v-if="!game.result.value" size="sm" />
      <template v-else>
        <button type="button" :class="[kid.btn, kid.btnPrimary]" @click="openResult">
          {{ t('memory.result.view') }}
        </button>
        <button type="button" :class="[kid.btn, kid.btnSecondary]" @click="$emit('retry')">
          {{ t('memory.result.retry') }}
        </button>
        <button type="button" :class="[kid.btn, kid.btnSecondary]" @click="$emit('exit')">
          {{ t('memory.result.levels') }}
        </button>
      </template>
    </div>
  </div>
</template>
