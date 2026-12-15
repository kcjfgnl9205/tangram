<script setup lang="ts">
import { computed, onUnmounted, ref, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { useCanvasStore } from '@/entities/canvas'
import { Canvas } from '@/widgets/canvas'
import { useGameStatus, type GameStat } from '@/shared/ui'

interface Props {
  loaded: boolean
}
defineProps<Props>()

const { t } = useI18n()
const canvasStore = useCanvasStore()
const { sessionStartedAt, currentScore, actionCount } = storeToRefs(canvasStore)

// 10ms 마다 현재 시각만 갱신한다 — 경과 시간은 세션 시작 시각에서 계산한다.
// 그래서 '다시하기'(startSession)를 누르면 시계도 함께 0 으로 돌아간다.
const now = ref(Date.now())
const ticker = window.setInterval(() => (now.value = Date.now()), 10)
onUnmounted(() => clearInterval(ticker))

const elapsed = computed(() => {
  if (!sessionStartedAt.value) return '00:00.00'
  const diff = Math.max(0, now.value - sessionStartedAt.value)
  const m = String(Math.floor(diff / 60000)).padStart(2, '0')
  const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0')
  // 백분의 1초 — 캔버스 안에 있던 표시와 같은 형식
  const cs = String(Math.floor((diff % 1000) / 10)).padStart(2, '0')
  return `${m}:${s}.${cs}`
})

const setStatus = useGameStatus()
watchEffect(() => {
  const stats: GameStat[] = [
    { key: 'time', label: t('tangram.detail.time'), value: elapsed.value },
    { key: 'moves', label: t('tangram.detail.moves'), value: String(actionCount.value) },
    { key: 'accuracy', label: t('tangram.detail.accuracy'), value: `${currentScore.value}%` },
  ]
  setStatus(stats)
})
</script>

<template>
  <!-- lg 미만에서는 무대 높이가 정해지지 않아 Canvas 의 h-full 이 무너진다 — 여기서 잡아 준다 -->
  <div class="h-[60dvh] w-full overflow-hidden lg:h-full">
    <Canvas :loaded="loaded" />
  </div>
</template>
