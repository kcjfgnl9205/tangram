<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  fetchSudokuDailyInfo,
  fetchSudokuLevels,
  SudokuRankingModal,
  type SudokuDailyInfo,
  type SudokuDifficulty,
  type SudokuLevel,
  type SudokuMode,
} from '@/entities/sudoku'
import { SudokuBoard } from '@/features/sudoku-game'
import { Button, GameLayout, Loading, PanelSection, Radio } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import SudokuInfoModal from './SudokuInfoModal.vue'

const { t } = useI18n()
const modalStore = useModalStore()

/**
 * 처음 열렸을 때 고를 단계. 4×4 는 모양 넷뿐이라 규칙을 익히는 용도에 가깝고,
 * 9×9 는 숫자 스도쿠를 아는 사람 몫이다 — 그 사이인 6×6 으로 연다.
 * 크기나 난이도가 DB 에서 빠져도 열려야 하므로 아래에서 단계씩 물러난다.
 */
const DEFAULT_SIZE = 6
const DEFAULT_DIFFICULTY: SudokuDifficulty = 'normal'

const levels = ref<SudokuLevel[]>([])
const loading = ref(true)
const failed = ref(false)

const selectedSize = ref<number | null>(null)
const selectedDifficulty = ref<SudokuDifficulty>(DEFAULT_DIFFICULTY)
const mode = ref<SudokuMode>('daily')
// 판을 새로 받기 위한 키 — 올릴 때마다 SudokuBoard 가 다시 마운트된다
const round = ref(0)
/** 지금 풀고 있는 문제와, 연습에서 '같은 문제 다시' 를 위해 붙잡아 둔 문제 */
const currentPuzzleId = ref<number | null>(null)
const replayPuzzleId = ref<number | null>(null)

/** 시작 전에도 랭킹을 볼 수 있게 미리 읽어 둔다 — 세션은 열지 않는다 */
const daily = ref<SudokuDailyInfo | null>(null)

/** 판 크기 목록 — 단계는 (크기, 난이도) 쌍이라 크기만 뽑아 중복을 없앤다 */
const sizes = computed(() => [...new Set(levels.value.map((l) => l.size))])
/** 고른 크기에 열려 있는 난이도 — 쉬운 것부터(fetch 가 칸 수 많은 순으로 준다) */
const difficulties = computed(() =>
  levels.value.filter((l) => l.size === selectedSize.value).map((l) => l.difficulty),
)

const selectedLevel = computed(
  () =>
    levels.value.find(
      (l) => l.size === selectedSize.value && l.difficulty === selectedDifficulty.value,
    ) ?? null,
)
const selectedLevelId = computed(() => selectedLevel.value?.id ?? null)
const ready = computed(() => !loading.value && !failed.value && levels.value.length > 0)

onMounted(async () => {
  try {
    levels.value = await fetchSudokuLevels()
    const first =
      levels.value.find((l) => l.size === DEFAULT_SIZE && l.difficulty === DEFAULT_DIFFICULTY) ??
      levels.value.find((l) => l.difficulty === DEFAULT_DIFFICULTY) ??
      levels.value[0]
    selectedSize.value = first?.size ?? null
    selectedDifficulty.value = first?.difficulty ?? DEFAULT_DIFFICULTY
  } catch (e) {
    console.error(e)
    failed.value = true
  } finally {
    loading.value = false
  }
})

// 크기를 바꿨는데 그 크기에 지금 난이도가 없으면 첫 난이도로 옮긴다
watch(selectedSize, () => {
  const available = difficulties.value
  if (!available.includes(selectedDifficulty.value)) {
    selectedDifficulty.value = available[0] ?? DEFAULT_DIFFICULTY
  }
})

// 단계·모드를 바꾸면 그 설정의 새 문제를 바로 깐다 — 시작 단추는 없다.
watch([selectedLevelId, mode], () => {
  replayPuzzleId.value = null
  currentPuzzleId.value = null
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

/** 같은 문제를 처음부터 — 연습에서만 의미가 있다 */
const replay = () => {
  replayPuzzleId.value = currentPuzzleId.value
  round.value += 1
}

const nextPuzzle = () => {
  replayPuzzleId.value = null
  round.value += 1
}

const openInfo = () => modalStore.onOpen(SudokuInfoModal)

const openRanking = () => {
  if (!selectedLevel.value || !daily.value) return
  modalStore.onOpen(SudokuRankingModal, {
    puzzleId: daily.value.puzzleId,
    size: selectedLevel.value.size,
    difficulty: selectedLevel.value.difficulty,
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
        v-if="selectedLevel"
        :key="`${round}-${mode}-${selectedLevel.id}`"
        :level-id="selectedLevel.id"
        :size="selectedLevel.size"
        :difficulty="selectedLevel.difficulty"
        :box-rows="selectedLevel.box_rows"
        :box-cols="selectedLevel.box_cols"
        :symbol-set="selectedLevel.symbol_set"
        :mode="mode"
        :puzzle-id="mode === 'practice' ? replayPuzzleId : null"
        @loaded="currentPuzzleId = $event"
        @retry="mode === 'practice' ? replay() : nextPuzzle()"
        @next="nextPuzzle"
        @exit="nextPuzzle"
      />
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
              v-for="size in sizes"
              :key="size"
              v-model="selectedSize"
              name="sudoku-level"
              :value="size"
            >
              <span class="tabular-nums">{{ size }} × {{ size }}</span>
            </Radio>
          </div>
        </PanelSection>

        <PanelSection :label="t('sudoku.difficulty.title')">
          <div class="grid grid-cols-3 gap-x-3 gap-y-2.5">
            <Radio
              v-for="d in difficulties"
              :key="d"
              v-model="selectedDifficulty"
              name="sudoku-difficulty"
              :value="d"
            >
              {{ t(`sudoku.difficulty.${d}`) }}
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
            <template v-if="mode === 'practice'">
              <Button variant="btn-default" block class="h-11" @click="replay">
                {{ t('sudoku.replay') }}
              </Button>
              <Button variant="btn-blue" block class="h-11" @click="nextPuzzle">
                {{ t('sudoku.newPuzzle') }}
              </Button>
            </template>
            <Button
              v-else
              variant="btn-blue"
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
