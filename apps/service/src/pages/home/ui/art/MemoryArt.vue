<script setup lang="ts">
/**
 * 카드 맞추기 카드 그림.
 *
 * 뒷면은 게임의 `MemoryCardBack` 과 같은 모습이다 — 파란 면에 흰 물음표.
 * 쉴 때는 여섯 장이 모두 엎어져 있고, 카드에 올리면 대각선으로 놓인 두 장이
 * 차례로 뒤집혀 **같은 그림**이 나온다. 짝이 맞았다는 걸 테두리 색이 함께 말한다
 * (움직임만으로 알리지 않는다 — rules/35).
 */
const CARD = { w: 62, h: 56, rx: 10 }
const SLOTS = [
  { x: 17, y: 14 },
  { x: 89, y: 14 },
  { x: 161, y: 14 },
  { x: 17, y: 80 },
  { x: 89, y: 80 },
  { x: 161, y: 80 },
] as const

/** 뒤집히는 두 장과, 두 번째 장이 한 박자 늦게 열리도록 주는 시차 */
const FLIPPED = [
  { slot: 0, backDelay: 'delay-[0ms]', faceDelay: 'delay-[150ms]' },
  { slot: 5, backDelay: 'delay-[120ms]', faceDelay: 'delay-[270ms]' },
] as const

const isFlipped = (index: number) => FLIPPED.some((f) => f.slot === index)
const flipOf = (index: number) => FLIPPED.find((f) => f.slot === index)
const center = (slot: { x: number; y: number }) => ({
  cx: slot.x + CARD.w / 2,
  cy: slot.y + CARD.h / 2,
})
</script>

<template>
  <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
    <defs>
      <!-- 짝이 맞는 두 장에 들어가는 같은 그림 -->
      <polygon
        id="home-memory-symbol"
        points="0,-15 3.82,-5.26 14.27,-4.64 6.18,2.01 8.82,12.14 0,6.5 -8.82,12.14 -6.18,2.01 -14.27,-4.64 -3.82,-5.26"
        fill="var(--color-tan-3)"
      />
    </defs>

    <!-- 끝까지 엎어져 있는 카드 -->
    <template v-for="(slot, index) in SLOTS" :key="`back-${index}`">
      <g v-if="!isFlipped(index)">
        <rect
          :x="slot.x"
          :y="slot.y"
          :width="CARD.w"
          :height="CARD.h"
          :rx="CARD.rx"
          fill="var(--color-primary)"
        />
        <text
          :x="center(slot).cx"
          :y="center(slot).cy + 9"
          text-anchor="middle"
          font-size="26"
          font-weight="700"
          fill="#fff"
        >
          ?
        </text>
      </g>
    </template>

    <!-- 뒤집히는 카드 — 뒷면이 좁아지며 사라지고 앞면이 그 자리에서 열린다 -->
    <template v-for="(slot, index) in SLOTS" :key="`flip-${index}`">
      <g v-if="isFlipped(index)">
        <g
          class="transition-[transform,opacity] duration-150 ease-soft group-hover:scale-x-0 group-hover:opacity-0 [transform-box:fill-box] [transform-origin:center]"
          :class="flipOf(index)?.backDelay"
        >
          <rect
            :x="slot.x"
            :y="slot.y"
            :width="CARD.w"
            :height="CARD.h"
            :rx="CARD.rx"
            fill="var(--color-primary)"
          />
          <text
            :x="center(slot).cx"
            :y="center(slot).cy + 9"
            text-anchor="middle"
            font-size="26"
            font-weight="700"
            fill="#fff"
          >
            ?
          </text>
        </g>

        <g
          class="scale-x-0 opacity-0 transition-[transform,opacity] duration-150 ease-soft group-hover:scale-x-100 group-hover:opacity-100 [transform-box:fill-box] [transform-origin:center]"
          :class="flipOf(index)?.faceDelay"
        >
          <rect
            :x="slot.x"
            :y="slot.y"
            :width="CARD.w"
            :height="CARD.h"
            :rx="CARD.rx"
            fill="color-mix(in srgb, var(--color-primary) 6%, #fff)"
            stroke="color-mix(in srgb, var(--color-primary) 50%, #fff)"
            stroke-width="2"
          />
          <use
            href="#home-memory-symbol"
            :transform="`translate(${center(slot).cx}, ${center(slot).cy})`"
          />
        </g>
      </g>
    </template>
  </svg>
</template>
