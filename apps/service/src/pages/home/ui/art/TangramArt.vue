<script setup lang="ts">
/**
 * 칠교 카드 그림.
 *
 * 꼭짓점을 눈대중으로 찍지 않았다 — `shared/lib/objects/tangram.ts` 가 쓰는
 * 조각 정의(한 변 8칸, 중심 기준 좌표 + 배치)를 그대로 풀어 적은 값이다.
 * 1칸 = 11px, 판 가운데 = (120, 75) 이라 판은 76..164 × 31..119 의 정사각형이고
 * 일곱 조각 넓이의 합이 정확히 64칸이라 빈틈도 겹침도 없다.
 *
 * 쉴 때는 흩어져 있다가 카드에 올리면 제자리로 모인다. 조각마다 조금씩 시차를
 * 둬서 한 덩어리로 '철컥' 붙지 않고 하나씩 맞춰지는 것처럼 보이게 했다.
 */
const PIECES = [
  {
    points: '76,31 164,31 120,75',
    fill: 'var(--theme-tangram01)',
    rest: 'translate-x-[-30px] translate-y-[-8px] rotate-[-10deg]',
    delay: 'delay-[60ms]',
  },
  {
    points: '164,119 164,31 120,75',
    fill: 'var(--theme-tangram02)',
    rest: 'translate-x-[26px] translate-y-[6px] rotate-[12deg]',
    delay: 'delay-[0ms]',
  },
  {
    points: '76,31 76,75 98,53',
    fill: 'var(--theme-tangram03)',
    rest: 'translate-x-[-40px] translate-y-[16px] rotate-[-28deg]',
    delay: 'delay-[120ms]',
  },
  {
    points: '98,53 76,75 98,97 120,75',
    fill: 'var(--theme-tangram04)',
    rest: 'translate-x-[-14px] translate-y-[-26px] rotate-[30deg]',
    delay: 'delay-[40ms]',
  },
  {
    points: '98,97 120,75 142,97',
    fill: 'var(--theme-tangram05)',
    rest: 'translate-x-[8px] translate-y-[30px] rotate-[-20deg]',
    delay: 'delay-[140ms]',
  },
  {
    points: '76,75 76,119 120,119',
    fill: 'var(--theme-tangram06)',
    rest: 'translate-x-[-28px] translate-y-[6px] rotate-[14deg]',
    delay: 'delay-[80ms]',
  },
  {
    points: '98,97 142,97 164,119 120,119',
    fill: 'var(--theme-tangram07)',
    rest: 'translate-x-[30px] translate-y-[14px] rotate-[-10deg]',
    delay: 'delay-[100ms]',
  },
] as const
</script>

<template>
  <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
    <!-- 맞춰야 할 자리. 다 맞으면 조각에 가려지므로 미리 지운다 -->
    <rect
      x="76"
      y="31"
      width="88"
      height="88"
      rx="2"
      fill="none"
      stroke="var(--color-line-strong)"
      stroke-width="1.5"
      stroke-dasharray="5 5"
      class="transition-opacity duration-200 group-hover:opacity-0"
    />

    <g stroke="var(--theme-outline)" stroke-width="1.2" stroke-linejoin="round">
      <g
        v-for="piece in PIECES"
        :key="piece.points"
        class="transition-transform duration-300 ease-soft group-hover:translate-x-0 group-hover:translate-y-0 group-hover:rotate-0 [transform-box:fill-box] [transform-origin:center]"
        :class="[piece.rest, piece.delay]"
      >
        <polygon :points="piece.points" :fill="piece.fill" />
      </g>
    </g>
  </svg>
</template>
