<script setup lang="ts">
import { computed, onBeforeUnmount, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SequenceBoardId } from '@/entities/sequence'
import { useGameStatus } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import { useSequenceGame, type Speed } from '../model/useSequenceGame'
import SequenceResultModal from './SequenceResultModal.vue'

interface Props {
  /** 랭킹을 나누는 판 구분 */
  board: SequenceBoardId
  /** 둘레에 놓을 버튼 수 */
  buttons: number
  /** false 면 전원만 켜진 대기 화면 — 시작은 패널 버튼으로 한다 */
  autoStart?: boolean
  /** 순서를 보여 주는 속도 */
  speed?: Speed
}
const props = withDefaults(defineProps<Props>(), { autoStart: false, speed: 'normal' })
const emit = defineEmits<{ retry: [] }>()

const { t } = useI18n()
const game = useSequenceGame({ board: props.board, tiles: props.buttons, speed: props.speed })

// 10위 안에 들었을 때만 등록 창을 띄운다 — 순위 밖이면 게임기 화면의 점수로 충분하다
const modalStore = useModalStore()
watch(game.result, (result) => {
  if (!result || result.rank === null) return
  modalStore.onOpen(
    SequenceResultModal,
    {
      result,
      steps: game.score.value,
      board: props.board,
      submit: game.submit,
      onRetry: () => emit('retry'),
    },
    { transition: 'up' },
  )
})

// 등록 창이 열린 채 화면을 떠나면(뒤로 가기 등) 창만 남지 않게 닫는다
onBeforeUnmount(() => {
  if (modalStore.modals.some((m) => m.visible && m.component === SequenceResultModal)) {
    modalStore.onClose()
  }
})
if (props.autoStart) game.start()

/** 버튼이 놓이는 고리의 반지름(본체 지름 대비 %) */
const RING = 33
// 버튼이 많을수록 작게 — 이웃 버튼과 겹치지 않을 만큼만(본체 지름 대비 %)
const BUTTON_SIZE: Record<number, number> = { 4: 26, 6: 22, 9: 17 }
const buttonSize = BUTTON_SIZE[props.buttons] ?? 17

/**
 * 버튼 색 — 장난감 게임기처럼 선명한 원색. 앞의 넷(빨·파·노·초)이 기본이고
 * 버튼이 늘면 서로 헷갈리지 않는 색을 뒤에 붙인다. 테마와 무관하게 늘 같은 색이어야
 * '빨강 다음 파랑' 처럼 색으로 순서를 외울 수 있다.
 */
const PAD_COLORS = [
  '#ef4444', // 빨강
  '#3b82f6', // 파랑
  '#facc15', // 노랑
  '#22c55e', // 초록
  '#a855f7', // 보라
  '#f97316', // 주황
  '#06b6d4', // 하늘
  '#ec4899', // 분홍
  '#92400e', // 갈색 — 흰 본체 위에서 하양은 보이지 않는다
]

const colors = PAD_COLORS.slice(0, props.buttons)
const angleOf = (step: number) => (step / props.buttons) * 2 * Math.PI - Math.PI / 2
const at = (step: number, radius = RING) => ({
  left: `${50 + radius * Math.cos(angleOf(step))}%`,
  top: `${50 + radius * Math.sin(angleOf(step))}%`,
})

// 시계처럼 12시 방향부터 시계 방향으로 둘러 놓는다.
// 버튼 면은 왼쪽 위에서 빛이 드는 것처럼 밝은 색 → 제 색 → 어두운 색으로 칠해 볼록해 보이게 한다
const pads = colors.map((color, index) => {
  return {
    color,
    face: {
      background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${color} 55%, white), ${color} 55%, color-mix(in srgb, ${color} 75%, black))`,
      // 같은 색의 짙은 옆면이 아래로 비쳐 버튼에 두께가 생긴다
      boxShadow: `0 5px 0 color-mix(in srgb, ${color} 55%, black), 0 10px 16px rgba(30, 40, 70, 0.22)`,
    },
    style: { ...at(index), width: `${buttonSize}%` },
  }
})

// 버튼이 앉는 홈 — 고리 바깥 지름과 안쪽 지름
const groove = {
  outer: { width: `${Math.min(94, 2 * RING + buttonSize + 4)}%` },
  inner: { width: `${2 * RING - buttonSize - 4}%` },
}

// 버튼 사이사이의 작은 장식 점
const dots = colors.map((_, index) => at(index + 0.5))

const setStatus = useGameStatus()
watchEffect(() =>
  setStatus([
    { key: 'score', label: t('sequence.stat.score'), value: String(game.score.value) },
    { key: 'best', label: t('sequence.stat.best'), value: String(game.best.value) },
  ]),
)

/**
 * 가운데 화면을 눌러 시작·다시하기 한다 — 순서를 보여 주는 중이나 누를 차례에는
 * 버튼이 아니라 점수판이다. 멀리 있는 패널까지 가지 않고 게임기 안에서 끝낸다.
 */
const canStart = computed(() => game.status.value === 'idle' || game.status.value === 'over')
const startLabel = computed(() =>
  game.status.value === 'over' ? t('sequence.result.retry') : t('sequence.start'),
)

/** 화면(짙은 원) 공통 모양 — 버튼일 때와 점수판일 때가 같아야 한다 */
const SCREEN_CLASS =
  'flex h-full w-full items-center justify-center rounded-full bg-[radial-gradient(circle_at_50%_30%,#2d3556,#161a2c_75%)] px-3 text-center font-mono text-emerald-200 shadow-[inset_0_4px_10px_rgba(0,0,0,0.5)]'

const screenText = computed(() => {
  switch (game.status.value) {
    case 'showing':
      return t('sequence.watch')
    case 'input':
      return t('sequence.yourTurn')
    case 'over':
      return t('sequence.result.score', { n: game.score.value })
    default:
      return t('sequence.ready')
  }
})

/**
 * 꺼진 버튼을 덮는 막의 진하기 — 본체 색으로 덮어 색이 바랜 듯 보이게 한다. 누를 차례에는 조금 밝혀 '눌러도 된다' 는 걸 보여 준다.
 * filter 대신 막의 opacity 만 바꿔 움직임을 가볍게 한다
 */
const shade = (index: number) => {
  if (game.lit.value === index) return 'opacity-0'
  return game.status.value === 'input' ? 'opacity-25' : 'opacity-45'
}
</script>

<template>
  <!-- 본체 — 화면 높이에 맞춰 지름을 줄여 스크롤이 생기지 않게 한다 -->
  <div
    class="relative mx-auto aspect-square w-full max-w-[min(800px,calc(100dvh-9.5rem))] min-w-0 rounded-full bg-[radial-gradient(circle_at_30%_20%,#ffffff,#f1f4f8_55%,#e1e6ee)] shadow-[inset_0_2px_0_#ffffff,inset_0_-10px_20px_rgba(30,40,70,0.08),0_36px_70px_-24px_rgba(30,40,70,0.4)]"
  >
    <!-- 버튼이 앉는 홈 — 바깥 원을 파고 안쪽은 본체 색으로 다시 메운다 -->
    <div
      class="absolute top-1/2 left-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#dfe3ea] shadow-[inset_0_5px_12px_rgba(30,40,70,0.22),0_1px_0_#ffffff]"
      :style="groove.outer"
    />
    <div
      class="absolute top-1/2 left-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff,#eef1f6)] shadow-[0_4px_10px_rgba(30,40,70,0.15)]"
      :style="groove.inner"
    />

    <!-- 버튼 사이 장식 점 -->
    <span
      v-for="(dot, index) in dots"
      :key="`dot-${index}`"
      class="absolute aspect-square w-[1.6%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#c5ccd8] shadow-[inset_0_1px_1px_rgba(30,40,70,0.25)]"
      :style="dot"
      aria-hidden="true"
    />

    <!-- 버튼 — 자리 잡기(span)와 눌림(button)의 transform 을 나눠 서로 덮어쓰지 않게 한다 -->
    <span
      v-for="(pad, index) in pads"
      :key="index"
      class="absolute aspect-square -translate-x-1/2 -translate-y-1/2"
      :style="pad.style"
    >
      <!-- 켜질 때 버튼 뒤로 번지는 빛 -->
      <span
        class="pointer-events-none absolute -inset-[30%] rounded-full blur-xl transition-opacity duration-150"
        :class="game.lit.value === index ? 'opacity-80' : 'opacity-0'"
        :style="{ backgroundColor: pad.color }"
        aria-hidden="true"
      />
      <button
        type="button"
        class="relative h-full w-full cursor-pointer overflow-hidden rounded-full transition-transform duration-150 enabled:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-default"
        :class="game.lit.value === index ? 'translate-y-1 scale-95' : ''"
        :style="pad.face"
        :disabled="game.status.value !== 'input'"
        :aria-label="t('sequence.tile', { n: index + 1 })"
        @click="game.press(index)"
      >
        <!-- 윗면 반사광 -->
        <span
          class="pointer-events-none absolute top-[11%] left-[22%] h-[20%] w-[36%] -rotate-[20deg] rounded-full bg-white/60"
          aria-hidden="true"
        />
        <!-- 꺼진 상태의 막 -->
        <span
          class="pointer-events-none absolute inset-0 rounded-full bg-[#eef1f6] transition-opacity duration-150"
          :class="shade(index)"
          aria-hidden="true"
        />
      </button>
    </span>

    <!-- 가운데 원형 화면 — 흰 테 안에 짙은 화면 -->
    <div
      class="absolute top-1/2 left-1/2 grid aspect-square w-[40%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[linear-gradient(150deg,#ffffff,#e3e7ee)] p-[5%] shadow-[0_8px_20px_rgba(30,40,70,0.25),inset_0_-2px_4px_rgba(30,40,70,0.08)]"
    >
      <!-- 시작 전·끝난 뒤에는 화면 자체가 버튼이 된다 -->
      <button
        v-if="canStart"
        type="button"
        :class="SCREEN_CLASS"
        class="cursor-pointer transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary active:scale-95"
        @click="emit('retry')"
      >
        <span
          class="text-body-lg leading-none font-bold drop-shadow-[0_0_8px_rgba(167,243,208,0.6)]"
        >
          {{ startLabel }}
        </span>
      </button>
      <div v-else :class="SCREEN_CLASS">
        <span
          class="text-display-xl leading-none font-bold tabular-nums drop-shadow-[0_0_8px_rgba(167,243,208,0.6)]"
        >
          {{ String(game.score.value).padStart(2, '0') }}
        </span>
      </div>
      <!-- 화면에는 점수·시작만 둔다. 차례는 버튼 밝기로 보이고, 스크린리더에는 여기서 알린다 -->
      <span class="sr-only" role="status">{{ screenText }}</span>
    </div>
  </div>
</template>
