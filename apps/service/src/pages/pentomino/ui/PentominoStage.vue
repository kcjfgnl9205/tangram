<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { PentominoCanvas, getPath } from '@tangram/shared/pentomino'
import type { PentominoDesign } from '@tangram/shared/pentomino'
import type { CanvasObject } from '@tangram/shared/canvas'
import { preloadSfx, sfx } from '@/shared/lib'
import { useResizeObserver } from '@/shared/lib/composable'
import { useGameStatus, type GameStat } from '@/shared/ui'
import type { usePentominoGame } from '../model/usePentominoGame'

interface Props {
  game: ReturnType<typeof usePentominoGame>
  design: PentominoDesign
}
const props = defineProps<Props>()
const game = props.game

const { t } = useI18n()

// 칠교놀이와 같은 놓는 소리 — 회전·반전에는 내지 않는다
preloadSfx('place')
const onActionEnd = (kind: 'move' | 'rotate' | 'flip') => {
  if (kind === 'move') sfx.place()
  game.noteAction()
}

/**
 * 판 크기는 컨테이너에 맞춰 픽셀로 계산한다 — 칠교놀이(`updateSize`)와 같은 방식이다.
 * svg 에 `w-full` 만 주면 비율대로 높이가 늘어나 창이 낮을 때 화면을 넘겨 스크롤이 생긴다.
 */
const container = ref<HTMLElement | null>(null)
const size = ref({ width: 0, height: 0 })

const fit = (parentW: number, parentH: number) => {
  if (!parentW || !parentH) return
  const aspect = props.design.width / props.design.height
  const widthBasedHeight = parentW / aspect
  size.value =
    widthBasedHeight <= parentH
      ? { width: Math.floor(parentW), height: Math.floor(widthBasedHeight) }
      : { width: Math.floor(parentH * aspect), height: Math.floor(parentH) }
}

useResizeObserver(container, (entry) => fit(entry.contentRect.width, entry.contentRect.height))

// 관찰자의 첫 통지를 기다리지 않고 바로 한 번 잰다 —
// 통지가 늦으면 그 사이 판이 비율대로 늘어나 스크롤이 생긴 채로 남는다
onMounted(() => {
  const rect = container.value?.getBoundingClientRect()
  if (rect) fit(rect.width, rect.height)
})

/**
 * 크기는 **처음부터 px 로** 준다 (칠교놀이가 width/height 를 0 으로 시작하는 것과 같다).
 * 비워 두면 그 한 프레임 동안 svg 가 `w-full` 로 비율만큼 세로로 늘어나 컨테이너를
 * 밀어내고, 그 늘어난 높이를 첫 측정이 그대로 읽어 스크롤이 생긴 채 굳는다.
 * 창 크기를 바꾸면 그제야 제대로 된 값이 들어오던 게 이 때문이다.
 */
const canvasStyle = computed(() => ({
  width: `${size.value.width}px`,
  height: `${size.value.height}px`,
}))

/**
 * 정답 실루엣도 조각이 붙는 대상이다 — 조각이 아니라 배경이라 도형 모양으로 만들어 넘긴다.
 * 좌표는 저장할 때 이미 절대값이라 x·y·rotate 는 0 이다.
 */
const snapTargets = computed<CanvasObject[]>(() =>
  props.design.answer.coordinatesArr.map((coordinates, index) => ({
    id: `answer-${index}`,
    x: 0,
    y: 0,
    rotate: 0,
    coordinates,
  })),
)

// 10ms 마다 현재 시각만 갱신한다 — 경과 시간은 시작 시각에서 계산한다.
// '다시하기' 로 시작 시각을 되돌리면 시계도 함께 0 으로 돌아간다 (칠교와 같다)
const now = ref(Date.now())
const ticker = window.setInterval(() => (now.value = Date.now()), 10)
onUnmounted(() => clearInterval(ticker))

const elapsed = computed(() => {
  const diff = Math.max(0, now.value - game.startedAt.value)
  const m = String(Math.floor(diff / 60000)).padStart(2, '0')
  const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0')
  const cs = String(Math.floor((diff % 1000) / 10)).padStart(2, '0')
  return `${m}:${s}.${cs}`
})

const setStatus = useGameStatus()
watchEffect(() => {
  const stats: GameStat[] = [
    { key: 'time', label: t('tangram.detail.time'), value: elapsed.value },
    { key: 'moves', label: t('tangram.detail.moves'), value: String(game.moves.value) },
    { key: 'accuracy', label: t('tangram.detail.accuracy'), value: `${game.score.value}%` },
  ]
  setStatus(stats)
})
</script>

<template>
  <!-- lg 미만에서는 무대 높이가 정해지지 않아 캔버스의 h-full 이 무너진다 — 여기서 잡아 준다 -->
  <div
    ref="container"
    class="flex h-[60dvh] w-full items-center justify-center overflow-hidden lg:h-full"
  >
    <PentominoCanvas
      :editor="game.editor"
      :style="canvasStyle"
      preserveAspectRatio="none"
      board-class="rounded-2xl border-2 border-[var(--theme-border)] bg-[var(--theme-bg)]"
      :snap-targets="snapTargets"
      @action-end="onActionEnd"
    >
      <!-- 정답 실루엣 — 이 위에 조각을 올려 맞춘다 -->
      <template #background>
        <g class="answer-area">
          <path
            v-for="(coordinates, index) in design.answer.coordinatesArr"
            :key="index"
            :d="getPath(coordinates)"
            fill="var(--theme-board)"
            stroke="var(--theme-board)"
            stroke-width="1"
          />
        </g>
      </template>

      <!-- 정답 미리보기 — 조각 경계선만 조각 위에 덧그린다.
           칠교는 정답이 옆에 따로 있지만 펜토미노는 그 위에서 맞춰서, 채우면 판이 가려진다 -->
      <template #overlay>
        <g v-if="game.isAnswerPreview.value" class="answer-preview pointer-events-none">
          <path
            v-for="(coordinates, index) in design.answer.coordinatesArr"
            :key="index"
            :d="getPath(coordinates)"
            fill="none"
            stroke="var(--theme-outline)"
            stroke-width="4"
            stroke-linejoin="round"
          />
        </g>
      </template>
    </PentominoCanvas>
  </div>
</template>
