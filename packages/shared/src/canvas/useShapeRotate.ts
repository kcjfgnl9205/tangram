import { ref, type Ref } from 'vue'
import { getCalculateRotation, snapAngle } from './geometry'
import type { CanvasObject, Point } from './types'

export interface ShapeRotateOptions<T extends CanvasObject> {
  /** 지금 고른 도형들. 첫 번째 것을 돌린다 */
  selected: Ref<T[]>
  toPoint: (event: PointerEvent) => Point | null | undefined
  /** 각도를 눈금에 붙이는 함수. 기본은 칠교놀이와 같은 45도 스냅 */
  snap?: (angle: number) => number
  onEnd?: () => void
}

/**
 * 회전 손잡이 — 칠교놀이의 동작을 그대로 쓴다. 펜토미노도 같은 걸 쓴다.
 * 포인터가 향하는 각도를 그대로 따르고 눈금 근처(기본 45도, 오차 5도)에서만 붙는다.
 */
export function useShapeRotate<T extends CanvasObject>(options: ShapeRotateOptions<T>) {
  const { selected, toPoint } = options
  const isRotate = ref(false)
  const selectedObject = ref<T | null>(null) as Ref<T | null>
  const currentPoint = ref<Point>({ x: 0, y: 0 })

  const onPointerDown = (e: PointerEvent) => {
    try {
      const p = toPoint(e)
      if (!p) return

      selectedObject.value = selected.value[0] ?? null
      currentPoint.value.x = p.x
      currentPoint.value.y = p.y
      isRotate.value = true
    } catch (error) {
      console.error('오브젝트 회전 pointerdown 에러: ', error)
    } finally {
      document.addEventListener('pointermove', onPointerMove)
      document.addEventListener('pointerup', onPointerUp)
    }
  }

  const onPointerMove = (e: PointerEvent) => {
    try {
      if (!isRotate.value || !selectedObject.value) return
      const p = toPoint(e)
      if (!p) return

      const { x: cx, y: cy } = selectedObject.value
      const snap = options.snap ?? snapAngle
      selectedObject.value.rotate = snap(getCalculateRotation({ x: cx, y: cy }, p))
      currentPoint.value.x = p.x
      currentPoint.value.y = p.y
    } catch (error) {
      console.error('오브젝트 회전 pointermove 에러: ', error)
      document.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerup', onPointerUp)
    }
  }

  const onPointerUp = () => {
    try {
      isRotate.value = false
      options.onEnd?.()
    } catch (error) {
      console.error('오브젝트 회전 pointerup 에러: ', error)
    } finally {
      document.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerup', onPointerUp)
    }
  }

  return { onPointerDown, isRotate, currentPoint }
}
