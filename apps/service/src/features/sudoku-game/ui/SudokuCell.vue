<script setup lang="ts">
import { computed } from 'vue'
import { SudokuSymbol, type SudokuSymbolSet } from '@/entities/sudoku'

/**
 * 칸 하나.
 *
 * 포커스는 판 전체에서 **한 칸만** 받는다(roving tabindex) — 81칸이 모두 탭 순서에
 * 들어가면 키보드로 판을 지나가는 것만 한참 걸린다. 이동은 방향키가 맡고, 판이
 * 그 키를 듣는다(SudokuBoard).
 */
interface Props {
  value: number
  notes: number[]
  symbolSet: SudokuSymbolSet
  /** 처음부터 주어진 칸 — 고칠 수 없다 */
  given: boolean
  selected: boolean
  /** 고른 칸과 같은 박스 */
  inBox: boolean
  /** 고른 칸과 같은 기호 */
  twin: boolean
  /** 힌트로 채운 칸 */
  hinted: boolean
  /** 메모 격자의 칸 수 — 박스 모양을 따른다. 둘을 곱하면 판 크기다 */
  noteCols: number
  noteRows: number
  focusable: boolean
  label: string
}
const props = defineProps<Props>()
defineEmits<{ select: [] }>()

// 겹칠 수 있는 배경은 **센 것부터** 하나만 고른다. 여러 겹을 섞으면
// 고른 칸인지 같은 기호인지 색으로 읽히지 않는다.
//
// 맞고 틀림은 여기서 색으로 말하지 않는다 — 색이 답을 알려 주면 눌러 보는 것만으로
// 풀 수 있다. 판은 '어디를 보면 되는지' 만 거든다.
const tone = computed(() => {
  if (props.selected) return 'bg-primary/15'
  if (props.twin) return 'bg-primary/10'
  if (props.inBox) return 'bg-primary/5'
  if (props.given) return 'bg-surface-sub'
  return 'bg-white'
})

const ink = computed(() => {
  if (props.given) return 'text-ink'
  if (props.hinted) return 'text-ink-3'
  return 'text-primary'
})
</script>

<template>
  <button
    type="button"
    class="relative grid aspect-square cursor-pointer place-items-center transition-colors duration-150 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
    :class="[tone, ink, selected ? 'ring-2 ring-primary ring-inset' : '']"
    :tabindex="focusable ? 0 : -1"
    :aria-label="label"
    :aria-selected="selected"
    :data-given="given ? '' : undefined"
    @click="$emit('select')"
  >
    <SudokuSymbol v-if="value !== 0" :value="value" :set="symbolSet" />

    <!--
      메모 — 값이 없을 때만. 기호마다 **자리가 정해져 있다**: 몇 개를 적든 격자가
      그대로라 적을 때마다 눈이 다시 찾지 않아도 되고, 같은 자리의 메모를 칸끼리
      비교할 수 있다.

      `absolute inset-0` 으로 흐름에서 빼 둔다 — 안에 든 것이 커져도 칸을 밀지
      못한다. 9개를 적으면 칸이 늘어나 판이 일그러지던 게 이것 때문이었다.
    -->
    <span
      v-else-if="notes.length > 0"
      class="pointer-events-none absolute inset-0 grid p-[6%] text-ink-3"
      :style="{
        gridTemplateColumns: `repeat(${noteCols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${noteRows}, minmax(0, 1fr))`,
      }"
      aria-hidden="true"
    >
      <span
        v-for="slot in noteCols * noteRows"
        :key="slot"
        class="grid min-h-0 min-w-0 place-items-center"
      >
        <SudokuSymbol v-if="notes.includes(slot)" :value="slot" :set="symbolSet" variant="note" />
      </span>
    </span>

    <!-- 힌트로 채운 칸임을 색 말고도 알린다(rules/35) -->
    <span
      v-if="hinted"
      class="pointer-events-none absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-ink-3"
      aria-hidden="true"
    />
  </button>
</template>
