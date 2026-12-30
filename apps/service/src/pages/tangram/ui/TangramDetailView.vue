<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { cloneDeep } from 'lodash-es'
import { RouteNames } from '@/app/router/router-name'
import { useCanvasStore } from '@/entities/canvas'
import { fetchTangramDetail, incrementTangramView, useTangramTitle } from '@/entities/tangram'
import { GameLayout } from '@/shared/ui'
import TangramInfoModal from './TangramInfoModal.vue'
import TangramSettingsPanel from './TangramSettingsPanel.vue'
import TangramStage from './TangramStage.vue'
import { PuzzleSolvedModal } from '@/widgets/puzzle-solved-modal'
import { createObject, getResourceUrl } from '@/shared/lib'
import { useModalStore } from '@/shared/stores/modal.store'
import { useDocumentTitle } from '@/shared/lib/composable'
import { useTangramSolver, type ValidationResult } from '@/features/tangram-solver'
import { usePuzzleAnalytics } from '@/features/puzzle-analytics'
import type { Tangram } from '@/shared/types'

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const canvasStore = useCanvasStore()
const modalStore = useModalStore()
const { getTitle } = useTangramTitle()
const { objects, originalObjects, selectedObjects, isAnswerPreview } = storeToRefs(canvasStore)

const loaded = ref(false)
const tangram = ref<Tangram | null>(null)

// 퍼즐 key → 번역된 제목
const title = computed(() => getTitle(tangram.value))
// 패널 제목 — 칠교놀이(도안 이름). 도안을 아직 못 받았으면 게임 이름만 쓴다
const panelTitle = computed(() =>
  title.value ? `${t('tangram.title')}(${title.value})` : t('tangram.title'),
)
// 도안마다 다른 제목으로 검색되도록 "도안 이름 - 칠교놀이 풀기" 로 바꾼다
useDocumentTitle(
  computed(() => (title.value ? `${title.value} - ${t('meta.tangram.detail.title')}` : '')),
  computed(() => (title.value ? `${title.value} - ${t('meta.tangram.detail.description')}` : '')),
)

const openInfo = () => modalStore.onOpen(TangramInfoModal)

const analytics = usePuzzleAnalytics(() =>
  tangram.value
    ? {
        id: tangram.value.id,
        key: tangram.value.key,
        title: title.value,
        difficulty: tangram.value.difficulty,
      }
    : null,
)

const resetPuzzle = () => {
  objects.value = cloneDeep(originalObjects.value)
  selectedObjects.value = []
  isAnswerPreview.value = false
  // 정답 도달 후 재시작 — 세션 메트릭도 초기화
  canvasStore.startSession()
  if (tangram.value) {
    canvasStore.currentPuzzle = {
      id: tangram.value.id,
      key: tangram.value.key,
      title: title.value,
      difficulty: tangram.value.difficulty,
    }
  }
}

const goToList = () => {
  router.push({ name: RouteNames.TANGRAM_LIST })
}

useTangramSolver({
  onProgress: (r: ValidationResult) => {
    console.log(
      `진행도 ${(r.score * 100).toFixed(1)}% (빈: ${(r.uncovered * 100).toFixed(1)}%, 넘침: ${(r.overflow * 100).toFixed(1)}%, 겹침: ${(r.overlap * 100).toFixed(1)}%)`,
    )
  },
  onSolved: (r: ValidationResult) => {
    const finalScore = Math.round(r.score * 100)
    const durationSec = canvasStore.getElapsedSec()

    analytics.completed(finalScore)

    modalStore.onOpen(
      PuzzleSolvedModal,
      {
        durationSec,
        finalScore,
        onRetry: resetPuzzle,
        onConfirm: goToList,
      },
      { transition: 'up' },
    )
  },
})

onMounted(async () => {
  try {
    if (!route.params.id || !Number(route.params.id)) {
      router.push({ name: RouteNames.NOT_FOUND })
      return
    }

    const id = Number(route.params.id)
    const data = await fetchTangramDetail(id)
    if (!data) {
      router.push({ name: RouteNames.NOT_FOUND })
      return
    }
    tangram.value = data

    const res = await fetch(getResourceUrl(data.json_url))
    const response = await res.json()

    // 조회수 증가 (1시간에 1회, 비동기 fire-and-forget)
    incrementTangramView(id)

    const arr = []
    for (const obj of response) {
      const item = createObject(obj.type, { ...obj })
      arr.push(item)
    }

    objects.value = cloneDeep(arr)
    originalObjects.value = cloneDeep(arr)
    loaded.value = true

    analytics.start()
  } catch (e) {
    console.error(e)
  }
})
</script>

<template>
  <GameLayout :share-content="tangram?.key ?? tangram?.id">
    <TangramStage :loaded="loaded" />

    <template #panelHeader>
      <h1 class="min-w-0 flex-1 truncate text-body-lg font-semibold text-ink" :title="panelTitle">
        {{ panelTitle }}
      </h1>
      <button
        type="button"
        class="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-body-xs font-semibold text-ink-3 transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :aria-label="t('tangram.info.open')"
        @click="openInfo"
      >
        <span aria-hidden="true">i</span>
      </button>
    </template>

    <template #panel>
      <TangramSettingsPanel :title="title" @reset="resetPuzzle" />
    </template>
  </GameLayout>
</template>
