<script setup lang="ts">
/**
 * 카드 맞추기 카드 그림.
 *
 * SVG 가 아니라 HTML 로 그린다 — 게임의 `MemoryCard` 와 **같은 방법**으로
 * 카드를 Y축으로 돌리기 위해서다(perspective + transform-3d + backface-hidden).
 * SVG 안에서는 3D 회전이 제대로 서지 않아 폭만 줄었다 늘었다 하는 흉내가 된다.
 *
 * 쉴 때는 여섯 장이 모두 엎어져 있고, 카드에 올리면 대각선으로 놓인 두 장이
 * 차례로 뒤집혀 같은 그림이 나온다. 짝이 맞았다는 건 테두리 색이 함께 말한다
 * (움직임만으로 알리지 않는다 — rules/35).
 */
const CARDS = [
  { flip: true, delay: 'delay-[0ms]' },
  { flip: false, delay: '' },
  { flip: false, delay: '' },
  { flip: false, delay: '' },
  { flip: false, delay: '' },
  { flip: true, delay: 'delay-[180ms]' },
] as const

/** 짝이 맞는 두 장에 들어가는 같은 그림 */
const STAR =
  '0,-15 3.82,-5.26 14.27,-4.64 6.18,2.01 8.82,12.14 0,6.5 -8.82,12.14 -6.18,2.01 -14.27,-4.64 -3.82,-5.26'
</script>

<template>
  <div class="grid aspect-[240/150] w-full max-w-[280px] grid-cols-3 grid-rows-2 gap-2.5">
    <div v-for="(card, index) in CARDS" :key="index" class="perspective-midrange">
      <div
        class="relative h-full w-full transform-3d transition-transform duration-300 ease-soft"
        :class="card.flip ? ['group-hover:rotate-y-180', card.delay] : ''"
      >
        <!-- 뒷면 — 게임의 MemoryCardBack 과 같은 파란 면에 흰 물음표 -->
        <div
          class="absolute inset-0 grid place-items-center rounded-card bg-primary text-heading-md font-extrabold text-white backface-hidden"
        >
          ?
        </div>

        <!-- 앞면 — 반 바퀴 돌려 두고 뒤에 숨겨 둔다 -->
        <div
          class="absolute inset-0 grid place-items-center rounded-card border-2 border-primary/50 bg-primary/5 backface-hidden rotate-y-180"
        >
          <svg viewBox="-18 -18 36 36" class="h-3/5 w-3/5">
            <polygon :points="STAR" fill="var(--color-tan-3)" />
          </svg>
        </div>
      </div>
    </div>
  </div>
</template>
