<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { SudokuSymbol, symbolLabelKey, type SudokuSymbolSet } from '@/entities/sudoku'

/**
 * 기호 팔레트와 거드는 단추들.
 *
 * 판 바로 아래에 둔다 — 속성 패널로 보내면 모바일에서 판과 입력이 멀어져
 * 한 손으로 쓸 수 없다. 모양 레벨은 애초에 키보드로 칠 수 없는 기호를 쓴다.
 */
interface Props {
  size: number
  symbolSet: SudokuSymbolSet
  /** 값마다 몇 칸 남았는지 — 0이면 다 쓴 기호라 흐리게 한다 */
  remaining: number[]
  noteMode: boolean
  disabled: boolean
}
const props = defineProps<Props>()
defineEmits<{
  input: [value: number]
  erase: []
  hint: []
  toggleNote: []
}>()

const { t } = useI18n()

const labelOf = (value: number) => {
  const key = symbolLabelKey(value, props.symbolSet)
  return key ? t(key) : String(value)
}

const ACTION =
  'inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-white px-2 text-body-sm text-ink transition-colors hover:bg-surface-sub disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
</script>

<template>
  <div class="flex w-full flex-col gap-2">
    <!-- 기호 — 4·6·9 칸이 한 줄에 고르게 들어간다 -->
    <div
      class="grid gap-2"
      :style="{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }"
      role="group"
      :aria-label="t('sudoku.pad.label')"
    >
      <button
        v-for="value in size"
        :key="value"
        type="button"
        class="grid aspect-square cursor-pointer place-items-center rounded-xl border border-line-strong bg-white transition-colors hover:bg-surface-sub disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :class="remaining[value] === 0 ? 'opacity-35' : ''"
        :disabled="disabled"
        :aria-label="labelOf(value)"
        @click="$emit('input', value)"
      >
        <SudokuSymbol :value="value" :set="symbolSet" />
      </button>
    </div>

    <div class="flex gap-2">
      <button
        type="button"
        :class="[ACTION, noteMode ? 'border-primary bg-primary/10 text-primary' : '']"
        :disabled="disabled"
        :aria-pressed="noteMode"
        @click="$emit('toggleNote')"
      >
        {{ t('sudoku.pad.note') }}
      </button>
      <button type="button" :class="ACTION" :disabled="disabled" @click="$emit('erase')">
        {{ t('sudoku.pad.erase') }}
      </button>
      <button type="button" :class="ACTION" :disabled="disabled" @click="$emit('hint')">
        {{ t('sudoku.pad.hint') }}
      </button>
    </div>

    <!-- 힌트의 대가를 누르기 전에 알려 준다 — 누른 뒤에 알면 늦다 -->
    <p class="text-center text-body-xs text-ink-3">{{ t('sudoku.pad.hintNotice') }}</p>
  </div>
</template>
