<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  boxBorderClass,
  boxCellsOf,
  colOf,
  rowOf,
  symbolLabelKey,
  type SudokuMode,
  type SudokuSymbolSet,
} from '@/entities/sudoku'
import { useGameStatus } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import { useSudokuGame } from '../model/useSudokuGame'
import SudokuCell from './SudokuCell.vue'
import SudokuPad from './SudokuPad.vue'
import SudokuResultModal from './SudokuResultModal.vue'

interface Props {
  levelId: number
  size: number
  boxRows: number
  boxCols: number
  symbolSet: SudokuSymbolSet
  mode: SudokuMode
}
const props = defineProps<Props>()
const emit = defineEmits<{ retry: []; exit: [] }>()

const { t } = useI18n()
const modalStore = useModalStore()
const setStatus = useGameStatus()

const game = useSudokuGame({
  levelId: props.levelId,
  size: props.size,
  boxRows: props.boxRows,
  boxCols: props.boxCols,
  mode: props.mode,
})

onMounted(() => void game.start())

// ───────── 상태 줄 ─────────
watch(
  [game.elapsedMs, game.hinted, () => game.status.value],
  () => {
    setStatus([
      { key: 'time', label: t('sudoku.stat.time'), value: `${(game.elapsedMs.value / 1000) | 0}` },
      { key: 'hint', label: t('sudoku.stat.hint'), value: String(game.hinted.value.size) },
    ])
  },
  { immediate: true },
)

// ───────── 결과 ─────────
watch(
  () => game.status.value,
  (status) => {
    if (status === 'done') openResult()
  },
)

function openResult() {
  if (!game.result.value) return
  modalStore.onOpen(SudokuResultModal, {
    result: game.result.value,
    size: props.size,
    mode: props.mode,
    puzzleId: game.puzzleId.value,
    puzzleDate: game.puzzleDate.value,
    usedHint: game.usedHint.value,
    registeredRank: game.registeredRank.value,
    submit: game.submit,
    onRetry: () => emit('retry'),
    onExit: () => emit('exit'),
  })
}

// ───────── 칸 꾸미기 ─────────
const geometry = game.geometry

const selectedValue = computed(() =>
  game.selected.value === null ? 0 : (game.values.value[game.selected.value] ?? 0),
)

/** 고른 칸이 든 박스 — 지금 보는 묶음만 옅게 깔아 준다 */
const boxSet = computed(() => {
  const index = game.selected.value
  if (index === null) return new Set<number>()
  return new Set(boxCellsOf(index, geometry))
})

/** 스크린리더에 "3행 5열, 별" 처럼 읽힌다 */
const labelOf = (index: number) => {
  const value = game.values.value[index] ?? 0
  const key = symbolLabelKey(value, props.symbolSet)
  const symbol = value === 0 ? t('sudoku.cell.empty') : key ? t(key) : String(value)
  return t('sudoku.cell.label', {
    row: rowOf(index, geometry.size) + 1,
    col: colOf(index, geometry.size) + 1,
    symbol,
  })
}

// ───────── 키보드 ─────────
const cells = ref<(HTMLButtonElement | null)[]>([])
const setCell = (el: unknown, index: number) => {
  cells.value[index] = (el as HTMLButtonElement | null) ?? null
}

async function focusCell(index: number) {
  game.select(index)
  await nextTick()
  cells.value[index]?.focus()
}

const MOVE: Record<string, [row: number, col: number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

function move(key: string) {
  const { size } = geometry
  const from = game.selected.value ?? 0
  const [dr, dc] = MOVE[key] as [number, number]
  const row = Math.min(size - 1, Math.max(0, rowOf(from, size) + dr))
  const col = Math.min(size - 1, Math.max(0, colOf(from, size) + dc))
  void focusCell(row * size + col)
}

function onKeydown(event: KeyboardEvent) {
  const { key } = event

  if (MOVE[key]) {
    event.preventDefault()
    move(key)
    return
  }

  if (key === 'Backspace' || key === 'Delete' || key === '0') {
    event.preventDefault()
    game.erase()
    return
  }

  const digit = Number(key)
  if (Number.isInteger(digit) && digit >= 1 && digit <= geometry.size) {
    event.preventDefault()
    game.input(digit)
  }
}

defineExpose(game)
</script>

<template>
  <div class="flex w-full flex-col items-center gap-4">
    <!--
      판을 못 받았을 때 — 빈 판을 그대로 두면 눌러도 아무 일이 없는 판 앞에서
      이유를 모른 채 앉아 있게 된다. 연습 풀이 바닥나도 여기로 온다.
    -->
    <p
      v-if="game.status.value === 'failed'"
      class="w-full py-20 text-center text-body-md text-ink-3"
      role="status"
    >
      {{ t('sudoku.loadFail') }}
    </p>

    <template v-else>
      <!--
        판은 늘 정사각이고 폭에 맞춘다. 선은 바깥 3px · 박스 경계 2px · 그 안 1px 로
        세 단계다 — 바깥이 가장 세야 판의 끝이 먼저 읽힌다(boxBorderClass).
      -->
      <div
        class="grid w-full overflow-hidden rounded-xl border-[3px] border-ink-2 bg-white"
        :style="{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }"
        role="grid"
        :aria-label="t('sudoku.board.label', { size })"
        @keydown="onKeydown"
      >
        <SudokuCell
          v-for="(value, index) in game.values.value"
          :key="index"
          :ref="(el) => setCell((el as { $el?: HTMLButtonElement } | null)?.$el, index)"
          :class="boxBorderClass(index, geometry)"
          :value="value"
          :notes="game.notes.value[index] ?? []"
          :symbol-set="symbolSet"
          :given="game.given.value[index] ?? false"
          :selected="game.selected.value === index"
          :in-box="boxSet.has(index) && game.selected.value !== index"
          :twin="selectedValue !== 0 && value === selectedValue && game.selected.value !== index"
          :hinted="game.hinted.value.has(index)"
          :note-cols="boxCols"
          :note-rows="size / boxCols"
          :focusable="game.selected.value === null ? index === 0 : game.selected.value === index"
          :label="labelOf(index)"
          @select="focusCell(index)"
        />
      </div>

      <!--
        다 채웠는데 틀렸을 때 — 끝났는지 아닌지는 알려 주되 어느 칸인지는 말하지 않는다.
        역할이 status 라 스크린리더도 판을 떠나지 않고 듣는다(rules/35).
      -->
      <p
        v-if="game.notYet.value"
        class="w-full rounded-lg bg-surface-sub px-3 py-2 text-center text-body-sm text-ink-2"
        role="status"
      >
        {{ t('sudoku.notYet') }}
      </p>

      <SudokuPad
        :size="size"
        :symbol-set="symbolSet"
        :remaining="game.remaining.value"
        :note-mode="game.noteMode.value"
        :disabled="game.status.value !== 'playing'"
        @input="game.input"
        @erase="game.erase"
        @hint="game.hint"
        @toggle-note="game.noteMode.value = !game.noteMode.value"
      />
    </template>
  </div>
</template>
