<script setup lang="ts">
/**
 * 그림 맞추기 카드 그림.
 *
 * 색칠한 네모가 아니라 **한 장의 그림을 아홉 칸으로 자른 것**이다. 조각마다
 * 자기 자리의 그림만 오려 들고 있어서(clipPath), 조각이 엉뚱한 칸에 가 있으면
 * 그림이 끊겨 보이고 제자리로 돌아오면 한 장으로 이어진다 — 이 퍼즐의 전부다.
 *
 * 쉴 때는 섞여 있고(가운데가 빈칸), 카드에 올리면 제자리로 미끄러져 그림이 완성된다.
 */
const CELL = 36
const ORIGIN = { x: 66, y: 21 } // 3×3 판을 240×150 한가운데 둔 좌상단

/** 조각이 쉴 때 제자리에서 얼마나 떨어져 있는지 — 섞인 판을 만드는 값 */
const TILES = [
  { slot: 0, rest: 'translate-x-[36px] translate-y-[0px]', delay: 'delay-[0ms]' },
  { slot: 1, rest: 'translate-x-[36px] translate-y-[36px]', delay: 'delay-[40ms]' },
  { slot: 2, rest: 'translate-x-[-72px] translate-y-[0px]', delay: 'delay-[80ms]' },
  { slot: 3, rest: 'translate-x-[0px] translate-y-[36px]', delay: 'delay-[120ms]' },
  { slot: 4, rest: 'translate-x-[36px] translate-y-[36px]', delay: 'delay-[60ms]' },
  { slot: 5, rest: 'translate-x-[0px] translate-y-[-36px]', delay: 'delay-[100ms]' },
  { slot: 6, rest: 'translate-x-[36px] translate-y-[0px]', delay: 'delay-[140ms]' },
  { slot: 7, rest: 'translate-x-[-36px] translate-y-[-36px]', delay: 'delay-[20ms]' },
] as const

const cellOf = (slot: number) => ({
  x: ORIGIN.x + (slot % 3) * CELL,
  y: ORIGIN.y + Math.floor(slot / 3) * CELL,
})
</script>

<template>
  <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
    <defs>
      <!-- 조각들이 나눠 갖는 한 장의 그림 -->
      <g id="home-sliding-picture">
        <rect :x="ORIGIN.x" :y="ORIGIN.y" width="108" height="108" fill="#a8dcff" />
        <!-- 해·언덕·나무가 칸 경계를 가로지르게 둔다 — 그래야 섞였을 때 '끊긴 그림'으로 보인다 -->
        <circle cx="146" cy="46" r="17" fill="#ffd25e" />
        <path d="M66,96 Q96,62 132,92 T174,84 L174,129 L66,129 Z" fill="#6fcf97" />
        <path d="M66,116 Q100,88 138,112 T174,106 L174,129 L66,129 Z" fill="#2f9e68" />
        <rect x="88" y="86" width="7" height="22" rx="2" fill="#8b5e3c" />
        <circle cx="91.5" cy="80" r="15" fill="#3f9d72" />
        <circle cx="103" cy="86" r="9" fill="#4bb183" />
        <g stroke="#2f6d8c" stroke-width="2" fill="none" stroke-linecap="round">
          <path d="M110,40 q5,-5 10,0 q5,-5 10,0" />
        </g>
      </g>

      <clipPath v-for="tile in TILES" :id="`home-sliding-clip-${tile.slot}`" :key="tile.slot">
        <rect
          :x="cellOf(tile.slot).x + 1.5"
          :y="cellOf(tile.slot).y + 1.5"
          :width="CELL - 3"
          :height="CELL - 3"
          rx="5"
        />
      </clipPath>
    </defs>

    <!-- 다른 카드 그림과 크기를 맞춘다 — 카드 한 줄의 그림이 들쭉날쭉하면 격자가 흔들려 보인다 -->
    <g transform="translate(120 75) scale(1.17) translate(-120 -75)">
      <!-- 판. 조각이 빠진 자리는 이 바닥이 드러난다 -->
      <rect
        :x="ORIGIN.x"
        :y="ORIGIN.y"
        width="108"
        height="108"
        rx="8"
        fill="var(--color-surface-muted)"
        stroke="var(--color-line-strong)"
        stroke-width="1.5"
      />

      <g
        v-for="tile in TILES"
        :key="tile.slot"
        class="transition-transform duration-300 ease-soft group-hover:translate-x-0 group-hover:translate-y-0"
        :class="[tile.rest, tile.delay]"
      >
        <g :clip-path="`url(#home-sliding-clip-${tile.slot})`">
          <use href="#home-sliding-picture" />
        </g>
        <rect
          :x="cellOf(tile.slot).x + 1.5"
          :y="cellOf(tile.slot).y + 1.5"
          :width="CELL - 3"
          :height="CELL - 3"
          rx="5"
          fill="none"
          stroke="#fff"
          stroke-width="1.5"
        />
      </g>
    </g>
  </svg>
</template>
