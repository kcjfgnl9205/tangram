<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  fetchSlidingDailyInfo,
  fetchSlidingLevels,
  getSlidingImageUrl,
  SlidingRankingModal,
  type SlidingDailyInfo,
} from '@/entities/sliding'
import { SlidingBoard, SlidingReplayControl } from '@/features/sliding-game'
import { soundMuted, toggleSoundMuted } from '@/shared/lib'
import { Button, GameLayout, Loading, PanelSection, Radio, Toggle } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import SlidingInfoModal from './SlidingInfoModal.vue'
import type { SlidingLevel } from '@/shared/types'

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
const loading = ref(true)
const failed = ref(false)

/** 모두가 같은 날 같은 그림을 푼다. 서버가 정하고 한국 자정에 바뀐다 */
const daily = ref<SlidingDailyInfo | null>(null)

const selectedLevelId = ref<number | null>(null)
const playing = ref(false)
// 같은 판을 다시 시작할 때 보드를 새로 섞기 위한 키
const round = ref(0)

const selectedLevel = computed(
  () => levels.value.find((l) => l.id === selectedLevelId.value) ?? null,
)
const ready = computed(() => levels.value.length > 0 && daily.value !== null)

// Toggle 은 '켜짐' 을 받는데 저장된 값은 '꺼짐' 이라 뒤집어 넘긴다
const soundOn = computed({
  get: () => !soundMuted.value,
  set: () => toggleSoundMuted(),
})

onMounted(async () => {
  try {
    ;[levels.value, daily.value] = await Promise.all([
      fetchSlidingLevels(),
      fetchSlidingDailyInfo(),
    ])
    selectedLevelId.value =
      (levels.value.find((l) => l.size === DEFAULT_LEVEL_SIZE) ?? levels.value[0])?.id ?? null
  } catch (e) {
    console.error(e)
    failed.value = true
  } finally {
    loading.value = false
  }
})

// 판 크기를 바꾸면 진행 중인 게임을 접고 시작 전으로 돌아간다.
// 바로 새 판을 깔면 하던 판이 말없이 날아가므로 시작은 한 번 더 누르게 한다.
watch(selectedLevelId, () => {
  playing.value = false
})

const kstToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())

const start = async () => {
  // 화면을 켜 둔 채 자정을 넘기면 어제 그림으로 풀게 되고, 그 기록은 등록되지 않는다
  if (daily.value?.puzzleDate !== kstToday()) {
    try {
      daily.value = (await fetchSlidingDailyInfo()) ?? daily.value
    } catch (e) {
      console.error(e)
    }
  }
  round.value += 1
  playing.value = true
}

/** 정답 재생 제어는 패널에 있고 상태는 보드가 쥐고 있다 — 꺼내 쓴다 */
const board = ref<InstanceType<typeof SlidingBoard> | null>(null)
const setSpeed = (value: number) => {
  if (board.value) board.value.speed = value
}

const openInfo = () => modalStore.onOpen(SlidingInfoModal)

const openRanking = () => {
  if (!selectedLevel.value) return
  modalStore.onOpen(SlidingRankingModal, {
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
        v-if="playing && selectedLevel && daily"
        ref="board"
        :key="`${round}-${daily.imageId}`"
        :level-id="selectedLevel.id"
        :size="selectedLevel.size"
        :image-url="daily.imageUrl"
        :image-id="daily.imageId"
        @retry="start"
        @exit="playing = false"
      />

      <!-- 시작 전에는 맞출 그림을 그대로 보여 준다 — 외워 둘 그림이라 흐리게 덮지 않는다 -->
      <div v-else-if="daily" class="relative">
        <img
          :src="getSlidingImageUrl(daily.imageUrl)"
          :alt="t('sliding.image.preview')"
          class="aspect-square w-full rounded-card object-cover"
        />
        <div class="absolute inset-0 grid place-items-center">
          <!-- 어떤 색의 그림 위에서도 버튼이 묻히지 않게 흰 테를 두른다 -->
          <Button
            variant="btn-blue"
            class="h-14 px-8 text-body-lg shadow-modal ring-4 ring-white/80"
            :disabled="!selectedLevel"
            @click="start"
          >
            {{ t('sliding.start') }}
          </Button>
        </div>
      </div>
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

        <PanelSection v-if="daily" :label="t('sliding.daily.title')">
          <!-- 패널 폭을 꽉 채우면 특히 모바일에서 판보다 그림이 커 보여 작은 썸네일로 둔다 -->
          <div class="flex items-center gap-3">
            <img
              :src="getSlidingImageUrl(daily.thumbnailUrl)"
              :alt="t('sliding.image.preview')"
              class="h-14 w-14 shrink-0 rounded-control object-cover"
            />
            <div class="min-w-0 flex-1 text-body-xs text-ink-3">
              <p class="tabular-nums">{{ t('sliding.daily.date', { date: daily.puzzleDate }) }}</p>
              <p v-if="daily.author" class="mt-1">
                {{
                  t('sliding.image.credit', { author: daily.author, source: daily.source ?? '' })
                }}
              </p>
            </div>
          </div>
          <p class="mt-2.5 text-body-xs text-ink-3">{{ t('sliding.daily.hint') }}</p>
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
            <Button variant="btn-blue" block class="h-11" :disabled="!selectedLevel" @click="start">
              {{ playing ? t('sliding.result.retry') : t('sliding.start') }}
            </Button>
            <Button
              variant="btn-default"
              block
              class="h-11"
              :disabled="!selectedLevel"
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
