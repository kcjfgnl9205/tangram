<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  fetchSlidingDailyInfo,
  fetchSlidingImages,
  fetchSlidingLevels,
  getSlidingImageUrl,
  SlidingRankingModal,
  type SlidingDailyInfo,
  type SlidingMode,
} from '@/entities/sliding'
import { SlidingBoard, SlidingReplayControl } from '@/features/sliding-game'
import { soundMuted, toggleSoundMuted } from '@/shared/lib'
import { Button, GameLayout, Loading, PanelSection, Radio, Toggle } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import SlidingImagePickerModal from './SlidingImagePickerModal.vue'
import SlidingInfoModal from './SlidingInfoModal.vue'
import type { SlidingImage, SlidingLevel } from '@/shared/types'

const { t } = useI18n()
const modalStore = useModalStore()

/**
 * 처음 열렸을 때 고를 판 크기(한 변의 칸 수).
 *
 * 3×3 은 몇 수면 끝나서 "밀어서 맞춘다"는 감이 오기 전에 끝나고, 5×5 부터는 처음
 * 온 사람이 버거워한다. 그 사이인 4×4 로 연다.
 * 단계 id 는 DB 가 정하므로(지금은 4×4 가 id 1, 3×3 이 id 4) id 로 박지 않고 크기로 찾는다.
 */
const DEFAULT_LEVEL_SIZE = 4

const levels = ref<SlidingLevel[]>([])
const images = ref<SlidingImage[]>([])
const loading = ref(true)
const failed = ref(false)

const mode = ref<SlidingMode>('daily')
const daily = ref<SlidingDailyInfo | null>(null)

const selectedLevelId = ref<number | null>(null)
const selectedImageId = ref<number | null>(null)
const playing = ref(false)
// 같은 판을 다시 시작할 때 보드를 새로 섞기 위한 키
const round = ref(0)

const selectedLevel = computed(
  () => levels.value.find((l) => l.id === selectedLevelId.value) ?? null,
)
const selectedImage = computed(
  () => images.value.find((i) => i.id === selectedImageId.value) ?? null,
)

/*
 * 오늘의 그림은 **목록에서 찾지 않고** 서버가 준 주소를 그대로 쓴다.
 * 관리자가 달력에 꽂은 뒤 목록에서 내려도(is_active=false) 오늘 판은 열려야 한다.
 */
const activeImageId = computed(() =>
  mode.value === 'daily' ? (daily.value?.imageId ?? null) : selectedImageId.value,
)
const activeImageUrl = computed(() =>
  mode.value === 'daily'
    ? (daily.value?.imageUrl ?? null)
    : (selectedImage.value?.image_url ?? null),
)
const activeThumbnailUrl = computed(() =>
  mode.value === 'daily'
    ? (daily.value?.thumbnailUrl ?? null)
    : (selectedImage.value?.thumbnail_url ?? null),
)

const ready = computed(() => {
  if (loading.value || failed.value || levels.value.length === 0) return false
  return mode.value === 'daily' ? daily.value !== null : images.value.length > 0
})

// Toggle 은 '켜짐' 을 받는데 저장된 값은 '꺼짐' 이라 뒤집어 넘긴다
const soundOn = computed({
  get: () => !soundMuted.value,
  set: () => toggleSoundMuted(),
})

onMounted(async () => {
  try {
    ;[levels.value, images.value, daily.value] = await Promise.all([
      fetchSlidingLevels(),
      fetchSlidingImages(),
      // 오늘의 그림이 비어 있어도 연습은 돌아가야 한다 — 실패를 전체 실패로 보지 않는다
      fetchSlidingDailyInfo().catch(() => null),
    ])
    selectedLevelId.value =
      (levels.value.find((l) => l.size === DEFAULT_LEVEL_SIZE) ?? levels.value[0])?.id ?? null
    selectedImageId.value = images.value[0]?.id ?? null
    if (!daily.value) mode.value = 'practice'
  } catch (e) {
    console.error(e)
    failed.value = true
  } finally {
    loading.value = false
  }
})

// 단계나 그림을 바꾸면 진행 중인 게임을 접고 시작 전으로 돌아간다.
// 바로 새 판을 깔면 하던 판이 말없이 날아가므로 시작은 한 번 더 누르게 한다.
watch([selectedLevelId, selectedImageId, mode], () => {
  playing.value = false
})

const start = () => {
  round.value += 1
  playing.value = true
}

/** 정답 재생 제어는 패널에 있고 상태는 보드가 쥐고 있다 — 꺼내 쓴다 */
const board = ref<InstanceType<typeof SlidingBoard> | null>(null)
const setSpeed = (value: number) => {
  if (board.value) board.value.speed = value
}

const openInfo = () => modalStore.onOpen(SlidingInfoModal)

const openPicker = () => {
  modalStore.onOpen(SlidingImagePickerModal, {
    images: images.value,
    selectedId: selectedImageId.value,
    onSelect: (id: number) => {
      selectedImageId.value = id
    },
  })
}

const openRanking = () => {
  if (!selectedLevel.value || activeImageId.value === null) return
  modalStore.onOpen(SlidingRankingModal, {
    imageId: activeImageId.value,
    levelId: selectedLevel.value.id,
    size: selectedLevel.value.size,
  })
}
</script>

<template>
  <GameLayout>
    <!-- ───────── 왼쪽(모바일에선 위): 게임 ───────── -->
    <div v-if="loading" class="py-20"><Loading /></div>

    <p v-else-if="failed" class="py-20 text-center text-body-md text-ink-3">
      {{ t('sliding.loadFail') }}
    </p>

    <p v-else-if="!ready" class="py-20 text-center text-body-md text-ink-3">
      {{ t('sliding.empty') }}
    </p>

    <!--
      시작 전 그림과 퍼즐판이 **같은 껍데기**를 쓴다. 각자 크기를 계산하면
      시작을 누르는 순간 판이 커지거나 작아져 화면이 튄다.
      빼는 12.5rem = 헤더(4) + 상태 줄(3) + 아래 여백(2) + 판 밑 단추 줄(3.5).
    -->
    <div v-else class="mx-auto" :style="{ width: 'min(100%, 820px, calc(100dvh - 12.5rem))' }">
      <SlidingBoard
        v-if="playing && selectedLevel && activeImageUrl && activeImageId !== null"
        ref="board"
        :key="`${round}-${mode}-${activeImageId}`"
        :level-id="selectedLevel.id"
        :size="selectedLevel.size"
        :image-url="activeImageUrl"
        :image-id="activeImageId"
        :mode="mode"
        @retry="start"
        @exit="playing = false"
      />

      <!-- 시작 전에는 맞출 그림을 그대로 보여 준다 -->
      <img
        v-else-if="activeImageUrl"
        :src="getSlidingImageUrl(activeImageUrl)"
        :alt="t('sliding.image.preview')"
        class="aspect-square w-full rounded-card object-cover"
      />
    </div>

    <!-- ───────── 오른쪽(모바일에선 아래): 속성 ───────── -->
    <template #panelHeader>
      <h1 class="min-w-0 flex-1 truncate text-body-lg font-semibold text-ink">
        {{ t('sliding.title') }}
      </h1>
      <button
        type="button"
        class="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-body-xs font-semibold text-ink-3 transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :aria-label="t('sliding.info.open')"
        @click="openInfo"
      >
        <span aria-hidden="true">i</span>
      </button>
    </template>

    <template #panel>
      <template v-if="ready">
        <PanelSection :label="t('sliding.level.title')">
          <div class="grid grid-cols-2 gap-x-3 gap-y-2.5">
            <Radio
              v-for="level in levels"
              :key="level.id"
              v-model="selectedLevelId"
              name="sliding-level"
              :value="level.id"
            >
              <span class="tabular-nums">{{ level.size }} × {{ level.size }}</span>
            </Radio>
          </div>
        </PanelSection>

        <PanelSection :label="t('sliding.mode.title')">
          <div class="flex flex-col gap-2.5">
            <Radio v-model="mode" name="sliding-mode" value="daily" :disabled="!daily">
              {{ t('sliding.mode.daily') }}
            </Radio>
            <Radio v-model="mode" name="sliding-mode" value="practice">
              {{ t('sliding.mode.practice') }}
            </Radio>
          </div>
          <p class="mt-2.5 text-body-xs text-ink-3">
            {{ mode === 'daily' ? t('sliding.mode.dailyHint') : t('sliding.mode.practiceHint') }}
          </p>
          <p v-if="!daily" class="mt-1 text-body-xs text-ink-3">{{ t('sliding.mode.noDaily') }}</p>
          <p v-else-if="mode === 'daily'" class="mt-1 text-body-xs text-ink-3 tabular-nums">
            {{ t('sliding.mode.dailyDate', { date: daily.puzzleDate }) }}
          </p>
        </PanelSection>

        <PanelSection :label="t('sliding.image.title')">
          <!--
            지금 고른 그림은 '무엇을 골랐는지' 만 알려 주면 된다 — 패널 폭을 꽉 채우면
            특히 모바일에서 판보다 그림이 커 보인다. 작은 썸네일과 단추를 한 줄에 둔다.
          -->
          <div class="flex items-center gap-3">
            <img
              v-if="activeThumbnailUrl"
              :src="getSlidingImageUrl(activeThumbnailUrl)"
              :alt="t('sliding.image.preview')"
              class="h-14 w-14 shrink-0 rounded-control object-cover"
            />
            <!-- 오늘의 그림은 서버가 정한다 — 고를 수 있으면 랭킹이 뜻을 잃는다 -->
            <Button
              v-if="mode === 'practice'"
              variant="btn-default"
              class="h-10 min-w-0 flex-1"
              @click="openPicker"
            >
              {{ t('sliding.image.pick') }}
            </Button>
            <p v-else-if="daily?.author" class="min-w-0 flex-1 text-body-xs text-ink-3">
              {{ t('sliding.image.credit', { author: daily.author, source: daily.source ?? '' }) }}
            </p>
          </div>
        </PanelSection>

        <PanelSection>
          <div class="flex flex-col gap-3">
            <div class="flex items-center justify-between gap-3">
              <span class="text-body-sm text-ink">{{ t('sliding.sound.label') }}</span>
              <Toggle v-model="soundOn" :aria-label="t('sliding.sound.label')" />
            </div>
          </div>
        </PanelSection>

        <SlidingReplayControl
          :replaying="board?.replaying ?? false"
          :playing="board?.status === 'playing'"
          :voided="board?.voided ?? false"
          :disabled="!board?.imageReady"
          :speed="board?.speed ?? 1"
          @update:speed="setSpeed"
          @start="board?.startReplay()"
          @stop="board?.stopReplay()"
        />

        <PanelSection>
          <div class="flex flex-col gap-2">
            <Button
              variant="btn-blue"
              block
              class="h-11"
              :disabled="!selectedLevel || activeImageId === null"
              @click="start"
            >
              {{ playing ? t('sliding.result.retry') : t('sliding.start') }}
            </Button>
            <Button
              variant="btn-default"
              block
              class="h-11"
              :disabled="!selectedLevel || activeImageId === null"
              @click="openRanking"
            >
              {{ t('sliding.ranking.open') }}
            </Button>
          </div>
        </PanelSection>
      </template>
    </template>
  </GameLayout>
</template>
