<script setup lang="ts">
import { SUDOKU_SHAPES } from '@/entities/sudoku'

/**
 * 스도쿠 카드 그림.
 *
 * 기호는 지어내지 않고 게임의 `SUDOKU_SHAPES` 를 그대로 쓴다 — 4×4 단계는
 * 숫자 대신 모양(원·삼각형·사각형·별)으로 푼다는 게 이 게임의 성격이라서다.
 * 판도 실제로 성립하는 4×4 답이다(행·열·2×2 상자에 넷이 한 번씩).
 *
 * 쉴 때는 여덟 칸이 비어 있고, 카드에 올리면 빈칸이 하나씩 채워져 판이 완성된다.
 */
const CELL = 26
const ORIGIN = { x: 68, y: 23 }
const GLYPH = 0.66 // 24×24 기호를 칸에 맞추는 배율

/* prettier-ignore */
const SOLUTION = [
  1, 2, 3, 4,
  3, 4, 1, 2,
  2, 1, 4, 3,
  4, 3, 2, 1,
] as const

/**
 * 처음부터 적혀 있는 칸. 나머지 여덟 칸이 올려놨을 때 차례로 채워진다.
 * 네 기호가 두 번씩 고루 나오도록 골랐다 — 한두 종류만 깔리면 스도쿠로 보이지 않는다.
 */
const GIVEN = new Set([0, 2, 5, 7, 8, 10, 13, 15])

const DELAYS = [
  'delay-[0ms]',
  'delay-[40ms]',
  'delay-[80ms]',
  'delay-[120ms]',
  'delay-[160ms]',
  'delay-[200ms]',
  'delay-[240ms]',
  'delay-[280ms]',
] as const

let blankCount = 0
const cells = SOLUTION.map((value, index) => {
  const shape = SUDOKU_SHAPES[value - 1]
  const cx = ORIGIN.x + (index % 4) * CELL + CELL / 2
  const cy = ORIGIN.y + Math.floor(index / 4) * CELL + CELL / 2
  const given = GIVEN.has(index)
  return {
    index,
    given,
    path: shape?.path ?? '',
    color: shape?.color ?? 'currentColor',
    transform: `translate(${cx - 12 * GLYPH}, ${cy - 12 * GLYPH}) scale(${GLYPH})`,
    delay: given ? '' : (DELAYS[blankCount++] ?? 'delay-[0ms]'),
  }
})
</script>

<template>
  <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
    <!-- 다른 카드 그림과 크기를 맞춘다 -->
    <g transform="translate(120 75) scale(1.2) translate(-120 -75)">
      <rect
        :x="ORIGIN.x"
        :y="ORIGIN.y"
        width="104"
        height="104"
        rx="6"
        fill="#fff"
        stroke="var(--color-ink-2)"
        stroke-width="2.5"
      />
      <!-- 칸 선은 얇게, 2×2 상자 선은 굵게 — 상자가 눈에 들어와야 푸는 규칙이 보인다 -->
      <g stroke="var(--color-line)" stroke-width="1">
        <path d="M94 23V127M146 23V127M68 49H172M68 101H172" />
      </g>
      <g stroke="var(--color-ink-3)" stroke-width="2">
        <path d="M120 23V127M68 75H172" />
      </g>

      <!--
      기호를 놓는 transform 은 안쪽 path 에, 커졌다 작아지는 애니메이션은 바깥 g 에
      건다. 한 요소에 둘을 겹치면 CSS scale 이 '놓기 전' 원점을 기준으로 돌아
      기호가 판 밖으로 날아간다
    -->
      <g
        v-for="cell in cells"
        :key="cell.index"
        :class="
          cell.given
            ? ''
            : `scale-50 opacity-0 transition-[transform,opacity] duration-200 ease-soft group-hover:scale-100 group-hover:opacity-100 [transform-box:fill-box] [transform-origin:center] ${cell.delay}`
        "
      >
        <path :d="cell.path" :fill="cell.color" :transform="cell.transform" />
      </g>
    </g>
  </svg>
</template>
