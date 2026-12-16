<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import {
  HORIZONTAL_FLIP_PATH,
  ShapeCanvas,
  TOOL_ICON_SIZE,
  ToolIcon,
  VERTICAL_FLIP_PATH,
  useShapeDrag,
  useShapeRotate,
  renderSilhouettePng,
  type CanvasObject,
  type ShapeCanvasExposed,
} from '../../canvas'
import type { useCanvasEditor } from '../useCanvasEditor'

/**
 * 펜토미노 캔버스 — 칠교놀이와 **똑같이** 움직인다.
 * 같은 `ShapeCanvas` 에 같은 `useShapeDrag`·`useShapeRotate` 를 쓰고, 조각만 펜토미노다.
 * 캔버스 격자에 붙지 않고 다른 조각 꼭짓점에만 붙으며, 회전도 45도 눈금을 쓴다.
 *
 * 조각 밑에 `#background` 슬롯이 있다. 게임 화면은 여기에 정답 실루엣을 깐다.
 */
interface Props {
  editor: ReturnType<typeof useCanvasEditor>
  /** 반전 아이콘을 캔버스 안에 띄울지 — 게임에서 숨기고 싶을 때 끈다 */
  showFlipIcons?: boolean
  /** 아이콘·손잡이 색. 어드민엔 테마 전환이 없어 고정색을 쓴다 */
  accent?: string
  /** 판의 테두리·바탕. 기본값은 도안 만들기 화면의 모습이고, 게임은 테마 색을 넘긴다 */
  boardClass?: string
  /** 조각 말고도 붙을 대상 — 게임 화면이 정답 실루엣을 넘긴다 */
  snapTargets?: CanvasObject[]
}
const props = withDefaults(defineProps<Props>(), {
  showFlipIcons: true,
  accent: 'var(--theme-outline)',
  boardClass: 'rounded-2xl border-2 border-gray-200 bg-gray-50',
  snapTargets: () => [],
})
const editor = props.editor

/**
 * 조작이 끝난 시점 — 게임 화면이 여기서 정답을 채점한다 (끌기 중에는 채점하지 않는다).
 * 놓는 소리처럼 조작 종류에 따라 반응이 다른 건 앱이 정하도록 종류를 함께 넘긴다.
 */
const emit = defineEmits<{ actionEnd: [kind: 'move' | 'rotate' | 'flip'] }>()

const canvas = useTemplateRef<ShapeCanvasExposed>('canvas')
const toPoint = (event: PointerEvent) => canvas.value?.toPoint(event) ?? null

const viewBox = computed(() => ({ x: 0, y: 0, width: editor.width, height: editor.height }))

// 칠교놀이와 같은 끌기·회전. 소리는 actionEnd 를 받은 앱이 낸다
const drag = useShapeDrag({
  objects: editor.pieces,
  selected: editor.selectedObjects,
  toPoint,
  // 도안을 만드는 화면이라 꼭짓점–변 스냅까지 켠다 (칠교 playground 와 같다)
  includeEdgeSnap: true,
  extraSnapTargets: () => props.snapTargets,
  onEnd: (moved) => moved && emit('actionEnd', 'move'),
})
const rotate = useShapeRotate({
  selected: editor.selectedObjects,
  toPoint,
  onEnd: () => emit('actionEnd', 'rotate'),
})

const rotatingAngle = computed(() =>
  rotate.isRotate.value && editor.selectedPiece.value ? editor.selectedPiece.value.rotate : null,
)

const FLIP_ICONS = [
  { key: 'horizontal', label: '좌우반전', d: HORIZONTAL_FLIP_PATH },
  { key: 'vertical', label: '상하반전', d: VERTICAL_FLIP_PATH },
] as const

const GAP = 20
const flipAt = (index: number) =>
  editor.width / 2 -
  (FLIP_ICONS.length * TOOL_ICON_SIZE + (FLIP_ICONS.length - 1) * GAP) / 2 +
  index * (TOOL_ICON_SIZE + GAP)

/** 목록 썸네일 — 칠교놀이와 같은 단색 실루엣 PNG */
const toSilhouettePng = () => renderSilhouettePng(canvas.value?.svg, { areaSelector: '.pieces' })

defineExpose({ toSilhouettePng })

const onFlip = (axis: 'horizontal' | 'vertical') => {
  editor.flip(axis)
  emit('actionEnd', 'flip')
}

const onBackgroundDown = (event: PointerEvent) => {
  const target = event.target as HTMLElement
  if (target.closest('.toolbar')) return
  editor.selectedObjects.value = []
}
</script>

<template>
  <ShapeCanvas
    ref="canvas"
    class="pentomino-canvas w-full select-none"
    :class="boardClass"
    :objects="editor.pieces.value"
    :selected="editor.selectedObjects.value"
    :view-box="viewBox"
    objects-class="pieces"
    :fill="(object) => object.fill"
    :handle="{ fill: accent }"
    :rotating-angle="rotatingAngle"
    :rotate-point="rotate.currentPoint.value"
    @object-pointerdown="drag.onPointerDown"
    @rotate-pointerdown="(e) => rotate.onPointerDown(e)"
    @background-pointerdown="onBackgroundDown"
  >
    <template #background><slot name="background" /></template>

    <!-- 조각 위에 겹치는 것 — 게임 화면의 정답 미리보기가 여기로 들어온다 -->
    <slot name="overlay" />

    <!-- 좌우·상하 반전 — 칠교놀이와 같은 아이콘, 같은 자리 -->
    <template v-if="showFlipIcons && editor.selectedObjects.value.length > 0">
      <g
        v-for="(icon, index) in FLIP_ICONS"
        :key="icon.key"
        class="toolbar cursor-pointer"
        :transform="`translate(${flipAt(index)}, ${editor.height - TOOL_ICON_SIZE - GAP})`"
        @click="onFlip(icon.key)"
      >
        <title>{{ icon.label }}</title>
        <ToolIcon :d="icon.d" :color="accent" />
      </g>
    </template>
  </ShapeCanvas>
</template>
