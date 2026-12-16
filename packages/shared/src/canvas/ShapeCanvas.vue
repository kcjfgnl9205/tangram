<script setup lang="ts" generic="T extends CanvasObject">
import { computed, useTemplateRef } from 'vue'
import { getPath, getSize, toCanvasPoint } from './geometry'
import { ROTATE_PATH } from './icons'
import type { CanvasObject, Point, RotateHandleStyle, ViewBox } from './types'

/**
 * 도형 캔버스 — 칠교놀이와 펜토미노가 같이 쓴다.
 *
 * 그리기와 포인터 전달만 맡는다. 어디에 붙을지(꼭짓점 스냅 / 격자 스냅),
 * 몇 도에 붙을지(45도 / 90도), 소리·기록을 남길지는 **게임이 정한다** —
 * 두 게임이 실제로 다른 지점이 거기뿐이라서, 그 부분만 밖으로 냈다.
 *
 * 조각 밑에는 `#background`(정답 영역·실루엣), 위에는 기본 슬롯(툴바)이 들어간다.
 */
interface Props {
  /** 그릴 도형들. 배열 순서가 곧 z-index 다 (뒤가 위) */
  objects: T[]
  /** 지금 고른 도형들 — 테두리와 회전 손잡이가 여기에만 붙는다 */
  selected: T[]
  viewBox: ViewBox
  /** 도형 색. 칠교는 테마 CSS 변수를, 펜토미노는 조각 고정색을 돌려준다 */
  fill: (object: T) => string
  selectedStroke?: string
  selectedStrokeWidth?: number
  handle?: RotateHandleStyle
  /**
   * 도형들을 감쌀 그룹의 class.
   * 칠교놀이 PDF·PNG 내보내기가 `g.problem-area` 를 찾아 쓰므로 밖에서 정한다.
   */
  objectsClass?: string
  /** 회전 중일 때 보여 줄 각도. null 이면 툴팁을 띄우지 않는다 */
  rotatingAngle?: number | null
  /** 각도 툴팁이 따라갈 포인터 위치 (캔버스 좌표계) */
  rotatePoint?: Point | null
}
const props = withDefaults(defineProps<Props>(), {
  selectedStroke: '#000',
  selectedStrokeWidth: 4,
  rotatingAngle: null,
  rotatePoint: null,
})

const emit = defineEmits<{
  objectPointerdown: [event: PointerEvent, object: T]
  rotatePointerdown: [event: PointerEvent, object: T]
  backgroundPointerdown: [event: PointerEvent]
}>()

const svg = useTemplateRef<SVGSVGElement>('svg')

const HANDLE_DEFAULTS = {
  fill: '#1e293b',
  stroke: '#000',
  strokeWidth: 4,
  strokeOpacity: 0.3,
  scale: 1.5,
  gap: 70,
} satisfies Required<RotateHandleStyle>

const handle = computed(() => ({ ...HANDLE_DEFAULTS, ...props.handle }))

const svgViewBox = computed(() => {
  const { x, y, width, height } = props.viewBox
  return `${x} ${y} ${width} ${height}`
})

const isSelected = (object: T) => props.selected.some((o) => o.id === object.id)

/**
 * 회전 손잡이는 도형 위로 띄운다.
 * 좌표가 원점 중심이라 `-height/2` 가 곧 도형의 윗변이다.
 */
const handleTransform = (object: T) => {
  const { scale, gap } = handle.value
  const top = -getSize(object.coordinates).height / 2 - gap
  return `translate(${-20 * scale}, ${top}) scale(${scale})`
}

/** 포인터 위치를 이 캔버스의 좌표계로 옮긴다 — 드래그·회전을 맡은 쪽이 쓴다 */
const toPoint = (event: PointerEvent) => toCanvasPoint(svg.value, event)

defineExpose({ svg, toPoint })
</script>

<template>
  <svg ref="svg" :viewBox="svgViewBox" @pointerdown="emit('backgroundPointerdown', $event)">
    <!-- 조각 밑에 깔 것 — 칠교는 정답 영역, 펜토미노는 정답 실루엣 -->
    <slot name="background" />

    <g :class="objectsClass">
      <g
        v-for="object in objects"
        :key="object.id"
        :transform="`translate(${object.x}, ${object.y}) rotate(${object.rotate})`"
      >
        <g
          class="item cursor-pointer"
          @pointerdown.stop="emit('objectPointerdown', $event, object)"
        >
          <path
            :d="getPath(object.coordinates)"
            :fill="fill(object)"
            :stroke="fill(object)"
            stroke-width="0"
          />
          <path
            v-if="isSelected(object)"
            :d="getPath(object.coordinates)"
            :fill="fill(object)"
            :stroke="selectedStroke"
            :stroke-width="selectedStrokeWidth"
          />
        </g>

        <!-- 회전 손잡이 -->
        <g
          v-if="isSelected(object)"
          class="rotate cursor-pointer"
          :transform="handleTransform(object)"
          @pointerdown.stop="emit('rotatePointerdown', $event, object)"
        >
          <rect x="2" y="2" width="36" height="36" rx="18" :fill="handle.fill" />
          <rect
            x="2"
            y="2"
            width="36"
            height="36"
            rx="18"
            fill="none"
            :stroke="handle.stroke"
            :stroke-opacity="handle.strokeOpacity"
            :stroke-width="handle.strokeWidth"
          />
          <path :d="ROTATE_PATH" fill="#ffffff" />
        </g>
      </g>
    </g>

    <!-- 조각 위에 올릴 것 — 툴바 등 -->
    <slot />

    <!-- 회전 중 각도 -->
    <g
      v-if="rotatingAngle !== null && rotatePoint"
      :transform="`translate(${rotatePoint.x + 24}, ${rotatePoint.y - 24})`"
      class="pointer-events-none"
    >
      <rect x="0" y="-28" width="84" height="36" rx="6" :fill="handle.fill" />
      <text x="42" y="0" fill="#ffffff" font-size="22" font-weight="600" text-anchor="middle">
        {{ Math.round(rotatingAngle) }}°
      </text>
    </g>
  </svg>
</template>
