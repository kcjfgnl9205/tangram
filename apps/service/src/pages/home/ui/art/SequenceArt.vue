<script setup lang="ts">
/**
 * 순서 기억 카드 그림.
 *
 * 이 게임은 네모 타일이 아니라 **둥근 기기에 둥근 버튼이 고리처럼 박혀 있는**
 * 모양이다(`SequenceBoard`). 버튼 색도 거기서 쓰는 PAD_COLORS 앞의 여섯과 같다 —
 * '빨강 다음 파랑' 처럼 색으로 순서를 외우는 게임이라 색은 테마를 따르지 않는다.
 *
 * 쉴 때는 전부 꺼져 있고, 카드에 올리면 12시부터 시계 방향으로 하나씩 켜진다.
 */
const CENTER = { x: 120, y: 75 }
const RING = 46
const PAD = 12

const PAD_COLORS = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7', '#f97316'] as const

/** 게임과 같은 규칙 — 12시에서 시작해 시계 방향 */
const angleOf = (step: number) => (step / PAD_COLORS.length) * 2 * Math.PI - Math.PI / 2
const at = (step: number) => ({
  x: CENTER.x + RING * Math.cos(angleOf(step)),
  y: CENTER.y + RING * Math.sin(angleOf(step)),
})

/** 순서대로 켜지도록 버튼마다 한 박자씩 늦춘다 */
const DELAYS = [
  'delay-[0ms]',
  'delay-[70ms]',
  'delay-[140ms]',
  'delay-[210ms]',
  'delay-[280ms]',
  'delay-[350ms]',
] as const

const pads = PAD_COLORS.map((color, index) => ({
  color,
  ...at(index),
  delay: DELAYS[index] ?? 'delay-[0ms]',
}))
const dots = PAD_COLORS.map((_, index) => at(index + 0.5))
</script>

<template>
  <svg viewBox="0 0 240 150" class="block h-auto w-full max-w-[280px]">
    <!-- 본체 -->
    <circle
      :cx="CENTER.x"
      :cy="CENTER.y"
      r="66"
      fill="#f1f4f8"
      stroke="#e1e6ee"
      stroke-width="1.5"
    />
    <!-- 버튼이 앉는 홈 -->
    <circle
      :cx="CENTER.x"
      :cy="CENTER.y"
      :r="RING"
      fill="none"
      stroke="#dfe3ea"
      stroke-width="28"
    />
    <circle :cx="CENTER.x" :cy="CENTER.y" r="32" fill="#eef1f6" />

    <circle
      v-for="(dot, index) in dots"
      :key="`dot-${index}`"
      :cx="dot.x"
      :cy="dot.y"
      r="1.8"
      fill="#c5ccd8"
    />

    <g
      v-for="(pad, index) in pads"
      :key="index"
      class="opacity-35 transition-[opacity,transform] duration-150 ease-soft group-hover:scale-110 group-hover:opacity-100 [transform-box:fill-box] [transform-origin:center]"
      :class="pad.delay"
    >
      <circle :cx="pad.x" :cy="pad.y" :r="PAD" :fill="pad.color" />
      <!-- 왼쪽 위에서 빛이 드는 것처럼 — 버튼이 볼록해 보인다 -->
      <circle :cx="pad.x - 3.5" :cy="pad.y - 4" r="4" fill="#fff" opacity="0.45" />
    </g>
  </svg>
</template>
