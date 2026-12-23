<script setup lang="ts">
import { getInitFill, type PieceName } from '@tangram/shared/pentomino'

/**
 * 펜토미노 카드 그림.
 *
 * 6×5=30칸 판을 조각 여섯(I·U·X·P·F·L)으로 **빈칸 없이** 덮은 실제 해답이다.
 * 아무 모양이나 흩뿌리면 "다섯 칸을 이어 붙여 판을 채운다"는 이 게임의 전부가
 * 전달되지 않는다. 색도 지어내지 않고 게임이 쓰는 `getInitFill()` 을 그대로 쓴다.
 *
 * 쉴 때는 조각이 판 밖에 흩어져 있고, 카드에 올리면 제자리로 들어가 판이 꽉 찬다.
 */
const CELL = 20
const ORIGIN = { x: 60, y: 25 } // 6×5 판을 240×150 한가운데 둔 좌상단

/** 칸 좌표는 [행, 열] — 게임의 `PIECES` 와 같은 순서다 */
const PLACED: { name: PieceName; cells: [number, number][]; rest: string; delay: string }[] = [
  {
    name: 'I',
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ],
    rest: 'translate-x-[-44px] translate-y-[4px] rotate-[-8deg]',
    delay: 'delay-[0ms]',
  },
  {
    name: 'U',
    cells: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 1],
      [1, 3],
    ],
    rest: 'translate-x-[-6px] translate-y-[-20px] rotate-[10deg]',
    delay: 'delay-[60ms]',
  },
  {
    name: 'X',
    cells: [
      [1, 2],
      [2, 1],
      [2, 2],
      [2, 3],
      [3, 2],
    ],
    rest: 'translate-x-[34px] translate-y-[-16px] rotate-[-12deg]',
    delay: 'delay-[120ms]',
  },
  {
    name: 'P',
    cells: [
      [0, 4],
      [0, 5],
      [1, 4],
      [1, 5],
      [2, 5],
    ],
    rest: 'translate-x-[46px] translate-y-[-10px] rotate-[8deg]',
    delay: 'delay-[40ms]',
  },
  {
    name: 'F',
    cells: [
      [2, 4],
      [3, 3],
      [3, 4],
      [3, 5],
      [4, 5],
    ],
    rest: 'translate-x-[44px] translate-y-[18px] rotate-[-10deg]',
    delay: 'delay-[100ms]',
  },
  {
    name: 'L',
    cells: [
      [3, 1],
      [4, 1],
      [4, 2],
      [4, 3],
      [4, 4],
    ],
    rest: 'translate-x-[-30px] translate-y-[20px] rotate-[12deg]',
    delay: 'delay-[80ms]',
  },
]

const at = ([row, col]: [number, number]) => ({
  x: ORIGIN.x + col * CELL,
  y: ORIGIN.y + row * CELL,
})
</script>

<template>
  <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
    <!-- 채워야 할 판 -->
    <rect
      :x="ORIGIN.x"
      :y="ORIGIN.y"
      width="120"
      height="100"
      rx="4"
      fill="none"
      stroke="var(--color-line-strong)"
      stroke-width="1.5"
      stroke-dasharray="5 5"
      class="transition-opacity duration-200 group-hover:opacity-0"
    />

    <g
      v-for="piece in PLACED"
      :key="piece.name"
      class="transition-transform duration-300 ease-soft group-hover:translate-x-0 group-hover:translate-y-0 group-hover:rotate-0 [transform-box:fill-box] [transform-origin:center]"
      :class="[piece.rest, piece.delay]"
    >
      <rect
        v-for="(cell, index) in piece.cells"
        :key="index"
        :x="at(cell).x + 1"
        :y="at(cell).y + 1"
        :width="CELL - 2"
        :height="CELL - 2"
        rx="2.5"
        :fill="getInitFill(piece.name)"
      />
    </g>
  </svg>
</template>
