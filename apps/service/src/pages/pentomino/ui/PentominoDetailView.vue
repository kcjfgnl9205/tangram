<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { PentominoDesign } from '@tangram/shared/pentomino'
import { RouteNames } from '@/app/router/router-name'
import {
  fetchPentominoDesign,
  fetchPentominoDetail,
  incrementPentominoDownload,
  incrementPentominoView,
} from '@/entities/pentomino'
import { useTangramTitle } from '@/entities/tangram'
import { GameLayout, Loading } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import { useDocumentTitle } from '@/shared/lib/composable'
import { PuzzleSolvedModal } from '@/widgets/puzzle-solved-modal'
import type { Pentomino } from '@/shared/types'
import PentominoInfoModal from './PentominoInfoModal.vue'
import PentominoPanel from './PentominoPanel.vue'
import PentominoStage from './PentominoStage.vue'
import { usePentominoGame } from '../model/usePentominoGame'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const modalStore = useModalStore()
// 제목 해석 규칙은 칠교와 같다 — 추천 도안은 key 로 번역, 사용자 도안은 원문 그대로
const { getTitle } = useTangramTitle()

const pentomino = ref<Pentomino | null>(null)
const design = shallowRef<PentominoDesign | null>(null)
// 판 크기가 도안마다 달라서 도안을 받은 뒤에야 만들 수 있다.
// usePentominoGame 은 ref/computed 만 쓰므로 setup 밖에서 만들어도 된다
const game = shallowRef<ReturnType<typeof usePentominoGame> | null>(null)

const title = computed(() => getTitle(pentomino.value))
const panelTitle = computed(() =>
  title.value ? `${t('pentomino.title')}(${title.value})` : t('pentomino.title'),
)
// 도안마다 다른 제목으로 검색되도록 "도안 이름 - 펜토미노 풀기" 로 바꾼다
useDocumentTitle(
  computed(() => (title.value ? `${title.value} - ${t('meta.pentomino.detail.title')}` : '')),
  computed(() => (title.value ? `${title.value} - ${t('meta.pentomino.detail.description')}` : '')),
)

const openInfo = () => modalStore.onOpen(PentominoInfoModal)
const resetPuzzle = () => game.value?.reset()
const goToList = () => router.push({ name: RouteNames.PENTOMINO_LIST })

const handleSolved = () => {
  const current = game.value
  if (!current) return
  modalStore.onOpen(
    PuzzleSolvedModal,
    {
      durationSec: current.elapsedSec(),
      finalScore: current.score.value,
      onRetry: resetPuzzle,
      onConfirm: goToList,
    },
    { transition: 'up' },
  )
}

onMounted(async () => {
  try {
    if (!route.params.id || !Number(route.params.id)) {
      router.push({ name: RouteNames.NOT_FOUND })
      return
    }

    const id = Number(route.params.id)
    const data = await fetchPentominoDetail(id)
    if (!data) {
      router.push({ name: RouteNames.NOT_FOUND })
      return
    }
    pentomino.value = data

    design.value = await fetchPentominoDesign(data.json_url)
    game.value = usePentominoGame(design.value, { onSolved: handleSolved })

    // 조회수 증가 (하루 1회, 비동기 fire-and-forget)
    incrementPentominoView(id)
  } catch (e) {
    console.error(e)
  }
})
</script>

<template>
  <GameLayout :share-content="pentomino?.key ?? pentomino?.id">
    <PentominoStage v-if="game && design" :game="game" :design="design" />
    <div v-else class="flex h-[60dvh] w-full items-center justify-center lg:h-full">
      <Loading />
    </div>

    <template #panelHeader>
      <h1 class="min-w-0 flex-1 truncate text-body-lg font-semibold text-ink" :title="panelTitle">
        {{ panelTitle }}
      </h1>
      <button
        type="button"
        class="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-body-xs font-semibold text-ink-3 transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :aria-label="t('pentomino.info.open')"
        @click="openInfo"
      >
        <span aria-hidden="true">i</span>
      </button>
    </template>

    <template #panel>
      <PentominoPanel
        v-if="game && design"
        :game="game"
        :design="design"
        :title="title"
        @reset="resetPuzzle"
        @downloaded="pentomino && incrementPentominoDownload(pentomino.id)"
      />
    </template>
  </GameLayout>
</template>
