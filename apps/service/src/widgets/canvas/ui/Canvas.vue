<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { ShapeCanvas } from '@tangram/shared/canvas'
import { useCanvasStore } from '@/entities/canvas'
import { useDND, useRotate } from '@/features/canvas'
import { useResizeObserver } from '@/shared/lib/composable'
import { Toolbar } from '@/widgets/canvas'
import { getPath, type AnswerObject, updateSize, type TangramObject } from '@/shared/lib'

/**
 * 칠교놀이 캔버스.
 *
 * 그리기와 포인터 전달은 공용 `ShapeCanvas` 가 맡고(펜토미노도 같은 걸 쓴다),
 * 여기서는 칠교만의 것 — 테마 색, 정답 영역, 툴바, 꼭짓점 스냅(useDND) — 을 얹는다.
 */
interface Props {
  loaded: boolean
}
defineProps<Props>()

const container = ref<HTMLElement | null>(null)

const dnd = useDND()
const rotateComposable = useRotate()

const canvasStore = useCanvasStore()
const { width, height, viewBox, gap, objects, selectedObjects, isAnswerPreview, mode } =
  storeToRefs(canvasStore)

// 조각 색은 테마가 정한다 — 조각 이름이 곧 CSS 변수 이름이다
const themeFill = (object: TangramObject) => `var(--theme-${object.tangramType})`

const tangramObjects = computed(
  () => objects.value.filter((o) => o.type === 'tangram') as TangramObject[],
)
// 고를 수 있는 건 칠교 조각뿐이다 (정답 도형은 클릭 대상이 아니다)
const selectedTangrams = computed(() => selectedObjects.value as TangramObject[])

const answerObjects = computed(
  () => objects.value.filter((o) => o.type === 'answer') as AnswerObject[],
)

// 회전 중에만 각도를 띄운다
const rotatingAngle = computed(() =>
  rotateComposable.isRotate.value && selectedObjects.value[0]
    ? selectedObjects.value[0].rotate
    : null,
)

useResizeObserver(container, updateSize)

onMounted(() => {
  isAnswerPreview.value = false
})

const onBackgroundDown = (e: PointerEvent) => {
  const target = e.target as HTMLElement
  if (target.closest('.toolbar')) return
  selectedObjects.value = []
}
</script>

<template>
  <div ref="container" class="w-full h-full flex flex-col items-center justify-center gap-2">
    <!-- 로딩중.. -->
    <template v-if="!loaded">
      <div
        :style="{ width: `${width}px`, height: `${height}px` }"
        class="flex justify-center items-center"
      >
        <div class="flex items-center justify-center pt-6">
          <div
            style="border-top-color: transparent"
            class="w-16 h-16 border-4 border-blue-500 rounded-full animate-spin"
          ></div>
        </div>
      </div>
    </template>

    <ShapeCanvas
      v-else
      :style="{ width: `${width}px`, height: `${height}px` }"
      class="canvas w-full h-full border-2 rounded-2xl flex flex-col items-center justify-center bg-[var(--theme-bg)] border-[var(--theme-border)]"
      preserveAspectRatio="none"
      :objects="tangramObjects"
      :selected="selectedTangrams"
      :view-box="viewBox"
      :fill="themeFill"
      objects-class="problem-area"
      :handle="{ fill: 'var(--theme-outline)' }"
      :rotating-angle="rotatingAngle"
      :rotate-point="rotateComposable.currentPoint.value"
      @object-pointerdown="dnd.onPointerDown"
      @rotate-pointerdown="(e) => rotateComposable.onPointerDown(e)"
      @background-pointerdown="onBackgroundDown"
    >
      <template #background>
        <!-- 시간·횟수·정답률은 캔버스 밖 상태 줄에서 보여 준다 (TangramStage) -->
        <!-- 정답영역 (puzzle 모드 전용) -->
        <g v-if="mode !== 'playground'" class="answer-area">
          <!-- 정답 도형 -->
          <template v-for="obj in answerObjects" :key="obj.id">
            <template v-for="(coordinates, j) in obj.coordinatesArr" :key="j">
              <g :transform="`translate(${obj.x}, ${obj.y}) rotate(${obj.rotate})`">
                <g class="item">
                  <path :d="getPath(coordinates)" class="answer-board" stroke-width="1" />
                </g>
              </g>
            </template>
          </template>
          <template v-if="isAnswerPreview">
            <template v-for="obj in answerObjects" :key="obj.id">
              <template v-for="(coordinates, j) in obj.coordinatesArr" :key="j">
                <g :transform="`translate(${obj.x}, ${obj.y}) rotate(${obj.rotate})`">
                  <path
                    :d="getPath(coordinates)"
                    class="answer-board-preview"
                    stroke="#000"
                    stroke-width="2"
                  />
                </g>
              </template>
            </template>
          </template>
        </g>

        <rect
          v-if="mode !== 'playground'"
          :x="viewBox.width / 2 + gap"
          y="0"
          :width="viewBox.width / 2 - gap"
          :height="viewBox.height"
          fill="transparent"
          rx="12"
        />
      </template>

      <Toolbar />
    </ShapeCanvas>
  </div>
</template>
