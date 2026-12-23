<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { PanelSection } from '@/shared/ui'

/**
 * 정답 재생 제어 — 오른쪽 설정 패널에 들어간다.
 *
 * 판 아래가 아니라 패널에 두는 이유: 판은 세로를 꽉 채우므로 그 밑에 둔 줄은
 * 창이 낮은 화면에서 그대로 화면 밖으로 밀린다.
 */
interface Props {
  /** 재생 중 */
  replaying: boolean
  /** 풀던 중 — 이때 누르면 기록이 날아가므로 한 번 더 묻는다 */
  playing: boolean
  /** 이미 정답을 봐서 랭킹에서 빠진 판 */
  voided: boolean
  /** 그림을 다 받기 전에는 누를 수 없다 */
  disabled: boolean
  /** 재생 배속 */
  speed: number
}
const props = defineProps<Props>()
const emit = defineEmits<{
  'update:speed': [value: number]
  start: []
  stop: []
}>()

const { t } = useI18n()

/** 손이 미끄러져 기록을 날리지 않게 한 번 더 묻는다. 모달까지 띄울 일은 아니라 글자만 바꾼다 */
const confirming = ref(false)
// 재생이 끝나면 확인 상태도 풀어 둔다 — 다음에 누를 때 또 묻게
watch(
  () => props.replaying,
  (value) => {
    if (!value) confirming.value = false
  },
)

const label = computed(() => {
  if (props.replaying) return t('sliding.replay.stop')
  return confirming.value ? t('sliding.replay.confirm') : t('sliding.replay.start')
})

function onClick() {
  if (props.replaying) {
    emit('stop')
    return
  }
  if (props.playing && !props.voided && !confirming.value) {
    confirming.value = true
    return
  }
  confirming.value = false
  emit('start')
}

// 6×6 은 400수가 넘어 1배속이면 1분이 넘는다 — 빠른 쪽을 넉넉히 열어 둔다
const SPEEDS = [0.5, 1, 1.5, 2, 3, 4]
// range 는 문자열을 준다 — 눈금 번호로 받아 배속으로 바꾼다
const tick = computed({
  get: () => SPEEDS.indexOf(props.speed),
  set: (index: number) => emit('update:speed', SPEEDS[index] ?? 1),
})
const speedText = computed(() => t('sliding.replay.speedValue', { value: props.speed }))
</script>

<template>
  <PanelSection :label="t('sliding.replay.title')">
    <div class="flex flex-col gap-3">
      <button
        type="button"
        class="h-11 w-full cursor-pointer rounded-control border text-body-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-50"
        :class="
          confirming || replaying
            ? 'border-danger bg-danger/10 text-danger'
            : 'border-line-strong text-ink hover:border-primary hover:text-primary'
        "
        :disabled="disabled"
        @click="onClick"
      >
        {{ label }}
      </button>

      <div class="flex items-center gap-3">
        <label class="shrink-0 text-body-sm text-ink" for="sliding-replay-speed">
          {{ t('sliding.replay.speed') }}
        </label>
        <input
          id="sliding-replay-speed"
          v-model.number="tick"
          type="range"
          min="0"
          max="5"
          step="1"
          class="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-line accent-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          :aria-valuetext="speedText"
        />
        <output
          for="sliding-replay-speed"
          class="w-12 shrink-0 text-right text-body-sm font-semibold text-ink tabular-nums"
        >
          {{ speedText }}
        </output>
      </div>
    </div>
  </PanelSection>
</template>
