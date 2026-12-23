<script setup lang="ts">
import { getInitFill, type PieceName } from '@tangram/shared/pentomino'

/**
 * 펜토미노 카드 그림 — 위에 도안, 아래에 조각.
 *
 * 6×5=30칸 도안을 조각 여섯(I·U·X·P·F·L)으로 **빈칸 없이** 덮은 실제 해답이다.
 * 아무 모양이나 흩뿌리면 "다섯 칸을 이어 붙여 도안을 채운다"는 이 게임의 전부가
 * 전달되지 않는다. 색도 지어내지 않고 게임이 쓰는 `getInitFill()` 을 그대로 쓴다.
 *
 * 칸 좌표는 **맞춰진 자리** 그대로 두고, 쉴 때만 아래 조각판으로 옮기는 변환을
 * 건다. 올려놓으면 변환이 지워지며 조각이 하나씩 도안 안으로 들어간다.
 */
const CELL = 18
const ORIGIN = { x: 66, y: 6 } // 6×5 도안의 좌상단

/** 칸 좌표는 [행, 열] — 게임의 `PIECES` 와 같은 순서다. 조각판에 놓인 순서대로 적었다 */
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
    rest: 'translate-x-[-37px] translate-y-[72px] rotate-90 scale-[0.42]',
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
    rest: 'translate-x-[-33px] translate-y-[99px] rotate-[8deg] scale-[0.42]',
    delay: 'delay-[80ms]',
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
    rest: 'translate-x-[0px] translate-y-[72px] scale-[0.42]',
    delay: 'delay-[160ms]',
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
    rest: 'translate-x-[-16px] translate-y-[90px] rotate-[-6deg] scale-[0.42]',
    delay: 'delay-[240ms]',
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
    rest: 'translate-x-[22px] translate-y-[54px] rotate-[10deg] scale-[0.42]',
    delay: 'delay-[320ms]',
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
    rest: 'translate-x-[85px] translate-y-[45px] rotate-[-5deg] scale-[0.42]',
    delay: 'delay-[400ms]',
  },
]

const at = ([row, col]: [number, number]) => ({
  x: ORIGIN.x + col * CELL,
  y: ORIGIN.y + row * CELL,
})
</script>

<template>
  <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
    <!-- 도안 — 채워야 할 모양. 조각이 다 들어가면 그 밑에 완전히 가려진다 -->
    <rect
      :x="ORIGIN.x"
      :y="ORIGIN.y"
      width="108"
      height="90"
      rx="4"
      fill="var(--color-surface-muted)"
      stroke="var(--color-line-strong)"
      stroke-width="1.5"
      stroke-dasharray="5 4"
    />

    <!-- 조각판 — 조각이 다 올라가면 빈 판만 남으므로, 마지막 조각이 들어간 뒤 같이 걷힌다 -->
    <rect
      class="transition-opacity duration-300 delay-[480ms] group-hover:opacity-0"
      x="4"
      y="102"
      width="232"
      height="42"
      rx="8"
      fill="var(--color-surface-muted)"
      opacity="0.7"
    />

    <g
      v-for="piece in PLACED"
      :key="piece.name"
      class="transition-transform duration-300 ease-soft group-hover:translate-x-0 group-hover:translate-y-0 group-hover:scale-100 group-hover:rotate-0 [transform-box:fill-box] [transform-origin:center]"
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
