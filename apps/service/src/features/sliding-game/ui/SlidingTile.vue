<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  /** 조각의 원래 자리 — 그림에서 잘라 보여 줄 위치가 된다 */
  value: number
  /** 지금 놓인 자리 */
  index: number
  size: number
  imageUrl: string
  /** 빈 칸과 맞닿아 있어 밀 수 있는가 */
  movable: boolean
  /** 정답 재생 중 — 한 수의 간격(150ms)에 맞춰 더 빨리 미끄러진다 */
  replaying: boolean
  /** 스크린리더가 읽을 이름 — 몇 번 조각인지 */
  label: string
}
const props = defineProps<Props>()
defineEmits<{ push: [] }>()

/**
 * 그림을 조각 수만큼 잘라 쓰지 않는다 — **한 장을 그대로 깔고 보이는 자리만 어긋나게** 한다.
 * 조각 파일을 따로 만들 필요가 없고, 격자 크기를 바꿔도 같은 그림을 다시 쓴다.
 */
const face = computed(() => {
  const row = Math.floor(props.value / props.size)
  const col = props.value % props.size
  const step = 100 / (props.size - 1)
  return {
    backgroundImage: `url(${props.imageUrl})`,
    backgroundSize: `${props.size * 100}% ${props.size * 100}%`,
    backgroundPosition: `${col * step}% ${row * step}%`,
  }
})

/** 조각은 격자에 쌓지 않고 제 자리로 밀어 놓는다 — 움직임이 transform 하나로 끝난다 */
const placement = computed(() => ({
  width: `${100 / props.size}%`,
  height: `${100 / props.size}%`,
  transform: `translate(${(props.index % props.size) * 100}%, ${Math.floor(props.index / props.size) * 100}%)`,
}))
</script>

<template>
  <!--
    탭 정지점은 판 전체가 하나다(SlidingBoard 가 가진다) — 조각마다 멈추면
    6×6 에서 35번을 눌러야 한다. 조각은 마우스·터치용이고 키보드는 방향키로 민다.
  -->
  <button
    type="button"
    tabindex="-1"
    :aria-label="label"
    class="absolute left-0 top-0 p-[2px] transition-transform ease-out focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary disabled:cursor-default"
    :class="[movable && 'cursor-pointer', replaying ? 'duration-150' : 'duration-200']"
    :style="placement"
    :disabled="!movable"
    @click="$emit('push')"
  >
    <span class="block h-full w-full rounded-[3px] bg-white shadow-sm" :style="face" />
  </button>
</template>
