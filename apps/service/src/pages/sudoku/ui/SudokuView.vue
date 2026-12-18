<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  boxBorderClass,
  fetchSudokuDailyInfo,
  fetchSudokuLevels,
  SudokuRankingModal,
  type SudokuDailyInfo,
  type SudokuGeometry,
  type SudokuLevel,
  type SudokuMode,
} from '@/entities/sudoku'
import { SudokuBoard } from '@/features/sudoku-game'
import { Button, GameLayout, Loading, PanelSection, Radio } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import SudokuInfoModal from './SudokuInfoModal.vue'

const { t } = useI18n()
const modalStore = useModalStore()

const levels = ref<SudokuLevel[]>([])
const loading = ref(true)
const failed = ref(false)

const selectedLevelId = ref<number | null>(null)
const mode = ref<SudokuMode>('daily')
const playing = ref(false)
// 같은 판을 다시 시작할 때 판을 새로 받기 위한 키
const round = ref(0)

/** 시작 전에도 랭킹을 볼 수 있게 미리 읽어 둔다 — 세션은 열지 않는다 */
const daily = ref<SudokuDailyInfo | null>(null)

const selectedLevel = computed(
  () => levels.value.find((l) => l.id === selectedLevelId.value) ?? null,
)
const ready = computed(() => !loading.value && !failed.value && levels.value.length > 0)

/** 빈 판에 박스 선을 긋기 위한 생김새 */
const placeholderGeometry = computed<SudokuGeometry | null>(() => {
  const level = selectedLevel.value
  if (!level) return null
  return { size: level.size, boxRows: level.box_rows, boxCols: level.box_cols }
})

onMounted(async () => {
  try {
    levels.value = await fetchSudokuLevels()
    selectedLevelId.value = levels.value[0]?.id ?? null
  } catch (e) {
    console.error(e)
    failed.value = true
  } finally {
    loading.value = false
  }
})

// 단계를 바꾸면 진행 중인 판을 접고 시작 전으로 돌아간다.
// 바로 새 판을 깔면 하던 판이 말없이 날아가므로 시작은 한 번 더 누르게 한다.
watch([selectedLevelId, mode], () => {
  playing.value = false
})

watch(
  selectedLevelId,
  async (id) => {
    daily.value = null
    if (id === null) return
    try {
      daily.value = await fetchSudokuDailyInfo(id)
    } catch (e) {
      console.error(e)
    }
  },
  { immediate: true },
)

const start = () => {
  round.value += 1
  playing.value = true
}

const openInfo = () => modalStore.onOpen(SudokuInfoModal)

const openRanking = () => {
  if (!selectedLevel.value || !daily.value) return
  modalStore.onOpen(SudokuRankingModal, {
    puzzleId: daily.value.puzzleId,
    size: selectedLevel.value.size,
    puzzleDate: daily.value.puzzleDate,
  })
}
</script>

<template>
  <GameLayout>
    <!-- ───────── 왼쪽(모바일에선 위): 게임 ───────── -->
    <div v-if="loading" class="py-20"><Loading /></div>

    <p v-else-if="failed" class="py-20 text-center text-body-md text-ink-3">
      {{ t('sudoku.loadFail') }}
    </p>

    <p v-else-if="!ready" class="py-20 text-center text-body-md text-ink-3">
      {{ t('sudoku.empty') }}
    </p>

    <!--
      판과 팔레트가 한 덩어리로 화면에 들어가야 한다. 빼는 20rem 은
      헤더(4) + 상태 줄(3) + 팔레트·단추·안내(약 11) + 여백(2) 이다.
    -->
    <div
      v-else
      class="mx-auto w-full"
      :style="{ maxWidth: 'min(100%, 560px, calc(100dvh - 20rem))' }"
    >
      <SudokuBoard
        v-if="playing && selectedLevel"
        :key="`${round}-${mode}`"
        :level-id="selectedLevel.id"
        :size="selectedLevel.size"
        :box-rows="selectedLevel.box_rows"
        :box-cols="selectedLevel.box_cols"
        :symbol-set="selectedLevel.symbol_set"
        :mode="mode"
        @retry="start"
        @exit="playing = false"
      />

      <!--
        시작 전에는 빈 판만 보여 준다 — 시작을 눌러도 크기가 변하지 않는다.
        박스 선도 실제 판과 똑같이 그어야 어떤 모양의 문제인지 미리 보인다.
      -->
      <div
        v-else-if="placeholderGeometry"
        class="grid aspect-square w-full overflow-hidden rounded-xl border-[3px] border-ink-2 bg-white"
        :style="{ gridTemplateColumns: `repeat(${placeholderGeometry.size}, minmax(0, 1fr))` }"
        aria-hidden="true"
      >
        <span
          v-for="i in placeholderGeometry.size * placeholderGeometry.size"
          :key="i"
          :class="boxBorderClass(i - 1, placeholderGeometry)"
        />
      </div>
    </div>

    <!-- ───────── 오른쪽(모바일에선 아래): 속성 ───────── -->
    <template #panelHeader>
      <h1 class="min-w-0 flex-1 truncate text-body-lg font-semibold text-ink">
        {{ t('sudoku.title') }}
      </h1>
      <button
        type="button"
        class="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-body-xs font-semibold text-ink-3 transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :aria-label="t('sudoku.info.open')"
        @click="openInfo"
      >
        <span aria-hidden="true">i</span>
      </button>
    </template>

    <template #panel>
      <template v-if="ready">
        <PanelSection :label="t('sudoku.level.title')">
          <div class="grid grid-cols-3 gap-x-3 gap-y-2.5">
            <Radio
              v-for="level in levels"
              :key="level.id"
              v-model="selectedLevelId"
              name="sudoku-level"
              :value="level.id"
            >
              <span class="tabular-nums">{{ level.size }} × {{ level.size }}</span>
            </Radio>
          </div>
        </PanelSection>

        <PanelSection :label="t('sudoku.mode.title')">
          <div class="flex flex-col gap-2.5">
            <Radio v-model="mode" name="sudoku-mode" value="daily">
              {{ t('sudoku.mode.daily') }}
            </Radio>
            <Radio v-model="mode" name="sudoku-mode" value="practice">
              {{ t('sudoku.mode.practice') }}
            </Radio>
          </div>
          <p class="mt-2.5 text-body-xs text-ink-3">
            {{ mode === 'daily' ? t('sudoku.mode.dailyHint') : t('sudoku.mode.practiceHint') }}
          </p>
          <p v-if="mode === 'daily' && daily" class="mt-1 text-body-xs text-ink-3 tabular-nums">
            {{ t('sudoku.mode.dailyDate', { date: daily.puzzleDate }) }}
          </p>
        </PanelSection>

        <PanelSection>
          <div class="flex flex-col gap-2">
            <Button variant="btn-blue" block class="h-11" :disabled="!selectedLevel" @click="start">
              {{ playing ? t('sudoku.result.retry') : t('sudoku.start') }}
            </Button>
            <Button
              variant="btn-default"
              block
              class="h-11"
              :disabled="!daily"
              @click="openRanking"
            >
              {{ t('sudoku.ranking.open') }}
            </Button>
          </div>
        </PanelSection>
      </template>
    </template>
  </GameLayout>
</template>
