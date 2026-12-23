<script setup lang="ts">
/**
 * 칠교 카드 그림 — 위에 도안, 아래에 조각.
 *
 * 꼭짓점을 눈대중으로 찍지 않았다. `shared/lib/objects/tangram.ts` 가 쓰는 조각
 * 정의(한 변 8칸, 중심 기준 좌표 + 배치)를 그대로 풀어 적은 값이다. 1칸 = 11px,
 * 도안 가운데 = (120, 50) 이라 도안은 76..164 × 6..94 의 정사각형이고, 일곱 조각
 * 넓이의 합이 정확히 64칸이라 빈틈도 겹침도 없이 도안을 덮는다.
 *
 * 조각의 좌표는 **맞춰진 자리** 그대로 두고, 쉴 때만 아래 조각판으로 옮겨 놓는
 * 변환을 건다. 그래서 올려놨을 때는 변환을 지우기만 하면(= 항등) 제자리로 간다.
 * 하나씩 차례로 들어가도록 조각마다 70ms 씩 늦췄다.
 */
const PIECES = [
  {
    points: '76,6 164,6 120,50',
    fill: 'var(--theme-tangram01)',
    rest: 'translate-x-[-90px] translate-y-[93px] rotate-[-8deg] scale-[0.45]',
    delay: 'delay-[0ms]',
  },
  {
    points: '164,94 164,6 120,50',
    fill: 'var(--theme-tangram02)',
    rest: 'translate-x-[-66px] translate-y-[71px] rotate-90 scale-[0.45]',
    delay: 'delay-[70ms]',
  },
  {
    points: '76,6 76,50 98,28',
    fill: 'var(--theme-tangram03)',
    rest: 'translate-x-[21px] translate-y-[93px] rotate-12 scale-[0.45]',
    delay: 'delay-[140ms]',
  },
  {
    points: '98,28 76,50 98,72 120,50',
    fill: 'var(--theme-tangram04)',
    rest: 'translate-x-[32px] translate-y-[71px] rotate-[15deg] scale-[0.45]',
    delay: 'delay-[210ms]',
  },
  {
    points: '98,72 120,50 142,72',
    fill: 'var(--theme-tangram05)',
    rest: 'translate-x-[37px] translate-y-[60px] rotate-[-10deg] scale-[0.45]',
    delay: 'delay-[280ms]',
  },
  {
    points: '76,50 76,94 120,94',
    fill: 'var(--theme-tangram06)',
    rest: 'translate-x-[86px] translate-y-[49px] rotate-[-18deg] scale-[0.45]',
    delay: 'delay-[350ms]',
  },
  {
    points: '98,72 142,72 164,94 120,94',
    fill: 'var(--theme-tangram07)',
    rest: 'translate-x-[84px] translate-y-[38px] rotate-[8deg] scale-[0.45]',
    delay: 'delay-[420ms]',
  },
] as const
</script>

<template>
  <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
    <!-- 도안 — 채워야 할 모양. 조각이 다 들어가면 그 밑에 완전히 가려진다 -->
    <rect
      x="76"
      y="6"
      width="88"
      height="88"
      rx="2"
      fill="var(--color-surface-muted)"
      stroke="var(--color-line-strong)"
      stroke-width="1.5"
      stroke-dasharray="5 4"
    />

    <!-- 조각판 — 조각이 다 올라가면 빈 판만 남으므로, 마지막 조각이 들어간 뒤 같이 걷힌다 -->
    <rect
      class="transition-opacity duration-300 delay-[500ms] group-hover:opacity-0"
      x="4"
      y="100"
      width="232"
      height="42"
      rx="8"
      fill="var(--color-surface-muted)"
      opacity="0.7"
    />

    <g stroke="var(--theme-outline)" stroke-width="1.2" stroke-linejoin="round">
      <g
        v-for="piece in PIECES"
        :key="piece.points"
        class="transition-transform duration-300 ease-soft group-hover:translate-x-0 group-hover:translate-y-0 group-hover:scale-100 group-hover:rotate-0 [transform-box:fill-box] [transform-origin:center]"
        :class="[piece.rest, piece.delay]"
      >
        <polygon :points="piece.points" :fill="piece.fill" />
      </g>
    </g>
  </svg>
</template>
