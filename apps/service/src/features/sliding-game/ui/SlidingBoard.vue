<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { emptyValueOf, formatElapsed, getSlidingImageUrl, movableIndexes } from '@/entities/sliding'
import { Button, Loading, useGameStatus } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import { useSlidingGame, type SlidingDirection } from '../model/useSlidingGame'
import SlidingTile from './SlidingTile.vue'
import SlidingResultModal from './SlidingResultModal.vue'

interface Props {
  levelId: number
  /** 한 변의 칸 수 */
  size: number
  /** 퍼즐판에 깔 정사각 원본 경로 */
  imageUrl: string
  /** 지금 푸는 그림 */
  imageId: number
}
const props = defineProps<Props>()
const emit = defineEmits<{ retry: []; exit: [] }>()

const { t } = useI18n()
const game = useSlidingGame({
  levelId: props.levelId,
  size: props.size,
  imageUrl: props.imageUrl,
  imageId: props.imageId,
})

const modalStore = useModalStore()
const stage = ref<HTMLElement | null>(null)

const src = computed(() => getSlidingImageUrl(props.imageUrl))

// 빈 칸은 그리지 않는다 — 그 자리가 비어 보이는 것이 곧 퍼즐이다.
// 놓인 순서가 아니라 조각 번호 순으로 그린다. 순서가 바뀌면 Vue 가 DOM 을 옮겨 끼우면서
// 미끄러지는 전환이 끊겨, 위아래로 민 조각이 순간이동한다.
const tiles = computed(() =>
  game.board.value
    .map((value, index) => ({ value, index }))
    .filter(({ value }) => value !== emptyValueOf(props.size))
    .sort((a, b) => a.value - b.value),
)
const movable = computed(() => movableIndexes(game.board.value, props.size))

const KEY_TO_DIRECTION: Record<string, SlidingDirection> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
}

function onKeydown(event: KeyboardEvent) {
  const direction = KEY_TO_DIRECTION[event.key]
  if (!direction) return
  // 방향키로 판이 움직이는 동안에는 화면이 함께 스크롤되지 않아야 한다
  event.preventDefault()
  game.moveByDirection(direction)
}

/**
 * 조각을 누르면 포커스가 그 조각으로 간다. 그런데 한 번 밀고 나면 그 조각은
 * 더 이상 밀 수 없어(`disabled`) 포커스를 잃고, 이어서 방향키가 먹지 않는다.
 * 판으로 포커스를 돌려 두면 마우스로 시작해 키보드로 이어 갈 수 있다.
 */
function push(index: number) {
  game.move(index)
  stage.value?.focus()
}

// 서버가 시간을 확정해 결과가 오면 모달을 띄운다. 닫아도 아래 '결과 보기' 로 다시 열 수 있다
function openResult() {
  const result = game.result.value
  if (!result) return
  modalStore.onOpen(
    SlidingResultModal,
    {
      result,
      moves: game.moves.value,
      levelId: props.levelId,
      size: props.size,
      registeredRank: game.submittedRank.value,
      voided: game.voided.value,
      submit: game.submit,
      onRetry: () => emit('retry'),
      onExit: () => emit('exit'),
    },
    { transition: 'up' },
  )
}
watch(game.result, openResult)

/**
 * 정답 재생 제어는 오른쪽 설정 패널에 있다 — 판 아래에 두면 세로가 좁은 화면에서
 * 화면 밖으로 밀린다. 패널은 이 컴포넌트 바깥(페이지)이라 상태와 조작을 열어 둔다.
 */
defineExpose({
  status: game.status,
  imageReady: game.imageReady,
  replaying: game.replaying,
  voided: game.voided,
  speed: game.speed,
  startReplay: game.startReplay,
  stopReplay: game.stopReplay,
})

// 결과 모달이 열린 채 화면을 떠나면(뒤로 가기 등) 모달만 남지 않게 닫는다
onBeforeUnmount(() => {
  if (modalStore.modals.some((m) => m.visible && m.component === SlidingResultModal)) {
    modalStore.onClose()
  }
})

// 시간·이동은 무대 상태 줄(GameLayout)이 그린다
const setStatus = useGameStatus()
watchEffect(() => {
  setStatus([
    {
      key: 'time',
      label: t('sliding.stat.time'),
      value: t('sliding.seconds', { value: formatElapsed(game.elapsedMs.value) }),
    },
    { key: 'moves', label: t('sliding.stat.moves'), value: String(game.moves.value) },
  ])
})
</script>

<template>
  <!-- 크기는 페이지가 정한다 — 시작 전 그림과 같은 껍데기를 써야 전환할 때 판이 튀지 않는다 -->
  <div class="w-full">
    <!--
      탭 정지점은 여기 하나다. 조각마다 멈추지 않고, 판에 포커스가 오면 방향키로 민다.
    -->
    <div
      ref="stage"
      tabindex="0"
      role="group"
      :aria-label="t('sliding.board.label', { size })"
      :aria-describedby="`sliding-help-${levelId}`"
      class="relative aspect-square w-full overflow-hidden rounded-xl bg-line/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      @keydown="onKeydown"
    >
      <SlidingTile
        v-for="tile in tiles"
        :key="tile.value"
        :value="tile.value"
        :index="tile.index"
        :size="size"
        :image-url="src"
        :movable="movable.includes(tile.index)"
        :replaying="game.replaying.value"
        :label="t('sliding.board.tile', { number: tile.value + 1 })"
        @push="push(tile.index)"
      />

      <!-- 그림을 다 받기 전에는 빈 조각을 밀게 되므로 기다린다 -->
      <div
        v-if="!game.imageReady.value"
        class="absolute inset-0 grid place-items-center bg-white/70"
      >
        <Loading />
      </div>
    </div>

    <p :id="`sliding-help-${levelId}`" class="sr-only">{{ t('sliding.board.help') }}</p>

    <div v-if="game.status.value === 'finished'" class="mt-4 flex flex-wrap justify-center gap-2">
      <Loading v-if="!game.result.value" size="sm" />
      <template v-else>
        <Button variant="btn-blue" class="h-10" @click="openResult">
          {{ t('sliding.result.view') }}
        </Button>
        <Button variant="btn-default" class="h-10" @click="$emit('retry')">
          {{ t('sliding.result.retry') }}
        </Button>
        <Button variant="btn-default" class="h-10" @click="$emit('exit')">
          {{ t('sliding.result.levels') }}
        </Button>
      </template>
    </div>
  </div>
</template>
