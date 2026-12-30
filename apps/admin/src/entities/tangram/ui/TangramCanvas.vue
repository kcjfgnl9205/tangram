<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import {
  ShapeCanvas,
  renderSilhouettePng,
  useShapeDrag,
  useShapeRotate,
  type ShapeCanvasExposed,
} from '@tangram/shared/canvas'
import { BOARD, getAnswerViewBox } from '../lib'
import type { useTangramEditor } from '../useTangramEditor'

/** 칠교 도안을 만드는 판 — 끌기·회전·스냅은 서비스·펜토미노와 같은 공용 캔버스가 맡는다 */
interface Props {
  editor: ReturnType<typeof useTangramEditor>
}
const props = defineProps<Props>()
const { pieces, selected } = props.editor

const canvas = useTemplateRef<ShapeCanvasExposed>('canvas')
const toPoint = (event: PointerEvent) => canvas.value?.toPoint(event) ?? null

const drag = useShapeDrag({ objects: pieces, selected, toPoint, includeEdgeSnap: true })
const rotate = useShapeRotate({ selected, toPoint })
const rotatingAngle = computed(() =>
  rotate.isRotate.value ? (selected.value[0]?.rotate ?? null) : null,
)

/** 목록 썸네일 — 조각을 한 색으로 칠한 실루엣 */
const toSilhouettePng = () =>
  renderSilhouettePng(canvas.value?.svg, {
    areaSelector: '.pieces',
    viewBox: getAnswerViewBox(pieces.value),
  })
defineExpose({ toSilhouettePng })
</script>

<template>
  <ShapeCanvas
    ref="canvas"
    class="w-full touch-none select-none rounded-panel border-2 border-line bg-surface-sub"
    :objects="pieces"
    :selected="selected"
    :view-box="{ x: 0, y: 0, ...BOARD }"
    objects-class="pieces"
    :fill="(piece) => piece.fill"
    :handle="{ fill: 'var(--theme-outline)' }"
    :rotating-angle="rotatingAngle"
    :rotate-point="rotate.currentPoint.value"
    @object-pointerdown="drag.onPointerDown"
    @rotate-pointerdown="(event) => rotate.onPointerDown(event)"
    @background-pointerdown="selected = []"
  />
</template>
