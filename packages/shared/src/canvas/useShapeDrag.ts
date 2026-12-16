import { ref, type Ref } from 'vue'
import { findSnapOffset } from './snap'
import type { CanvasObject, Point } from './types'

export interface ShapeDragOptions<T extends CanvasObject> {
  /** 캔버스 위의 모든 도형 — 스냅 후보이자 z-index 순서다 */
  objects: Ref<T[]>
  /** 지금 고른 도형들. 끌기 시작할 때 이 컴포저블이 갱신한다 */
  selected: Ref<T[]>
  /** 포인터 위치를 캔버스 좌표로 옮기는 함수 */
  toPoint: (event: PointerEvent) => Point | null | undefined
  /** 꼭짓점이 이 거리 안에 들어오면 붙는다. 끌 때마다 읽으므로 getter 도 받는다 */
  snapDistance?: number | (() => number)
  /** 꼭짓점–변 스냅까지 쓸지 (도안 만들기 화면 전용) */
  includeEdgeSnap?: boolean | (() => boolean)
  /**
   * 도형 말고도 붙을 대상 — 펜토미노 게임이 **정답 실루엣**을 여기로 넘긴다.
   * 끌 때마다 읽으므로 호출이 싼 getter(computed)를 넘긴다.
   */
  extraSnapTargets?: () => CanvasObject[]
  /** 끌기가 끝났을 때. moved 는 실제로 움직였는지 */
  onEnd?: (moved: boolean) => void
}

/**
 * 도형 끌기 — 칠교놀이의 동작을 그대로 쓴다. 펜토미노도 같은 걸 쓴다.
 *
 * 캔버스 격자에는 붙지 않는다. **다른 도형의 꼭짓점에만** 붙는다.
 * 소리·기록처럼 게임마다 다른 건 `onEnd` 로 밖에 맡긴다.
 */
/** 값이든 getter 든 받아 지금 값을 돌려준다 — 모드가 중간에 바뀌어도 따라가게 */
const resolve = <V>(source: V | (() => V) | undefined, fallback: V): V =>
  typeof source === 'function' ? (source as () => V)() : (source ?? fallback)

export function useShapeDrag<T extends CanvasObject>(options: ShapeDragOptions<T>) {
  const { objects, selected, toPoint } = options
  const isDrag = ref(false)
  const currentPoint = ref<Point>({ x: 0, y: 0 })
  const originalPos = ref<Point | null>(null)
  const dragOrigin = ref<Point | null>(null) // pointerDown 시 포인터 기준점
  const startPositions = ref<Map<string, Point>>(new Map()) // 각 오브젝트의 시작 좌표

  const onPointerDown = (e: PointerEvent, obj: T) => {
    try {
      if (e.button !== 0) return // 마우스 좌클릭만 허용

      // z-index 가장 위로 올리기(맨 위로 랜더링)
      const idx = objects.value.findIndex((o) => o.id === obj.id)
      if (idx !== -1) {
        const [picked] = objects.value.splice(idx, 1)
        if (picked) objects.value.push(picked)
      }

      // 선택된 객체 업데이트
      if (selected.value.length < 2) selected.value = [obj]

      originalPos.value = { x: obj.x, y: obj.y }

      const p = toPoint(e)
      if (p) dragOrigin.value = { x: p.x, y: p.y }

      // 드래그 시작 시점의 각 선택 오브젝트 원본 좌표 저장
      startPositions.value.clear()
      for (const o of selected.value) startPositions.value.set(o.id, { x: o.x, y: o.y })

      isDrag.value = true
    } catch (error) {
      console.error('DND pointerdown 에러: ', error)
    } finally {
      document.addEventListener('pointermove', onPointerMove)
      document.addEventListener('pointerup', onPointerUp)
    }
  }

  const onPointerMove = (e: PointerEvent) => {
    try {
      if (!isDrag.value || !dragOrigin.value) return
      const p = toPoint(e)
      if (!p) return

      const dx = p.x - dragOrigin.value.x
      const dy = p.y - dragOrigin.value.y

      for (const object of selected.value) {
        const start = startPositions.value.get(object.id)
        if (!start) continue

        // 이번 프레임 '제안 좌표' (스냅 전)
        const proposedX = start.x + dx
        const proposedY = start.y + dy
        let finalX = proposedX
        let finalY = proposedY

        if (selected.value.length === 1) {
          const snap = findSnapOffset(
            { ...object, x: proposedX, y: proposedY },
            [
              ...objects.value.filter((o) => o.id !== object.id),
              ...(options.extraSnapTargets?.() ?? []),
            ],
            resolve(options.snapDistance, 20),
            resolve(options.includeEdgeSnap, false),
          )
          if (snap) {
            finalX = proposedX + snap.dx
            finalY = proposedY + snap.dy
          }
        }

        // 누적 += 금지. 이번 프레임 결과만 직접 대입
        object.x = finalX
        object.y = finalY
      }
      currentPoint.value.x = p.x
      currentPoint.value.y = p.y
    } catch (error) {
      console.error('DND pointermove 에러: ', error)
      document.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerup', onPointerUp)
    }
  }

  const onPointerUp = (e: PointerEvent) => {
    try {
      dragOrigin.value = null

      const el = document.elementFromPoint(e.clientX, e.clientY)
      const isInsideSvg = el instanceof SVGElement
      if (!isInsideSvg && originalPos.value) {
        for (const object of selected.value) {
          object.x = originalPos.value.x
          object.y = originalPos.value.y
        }
      }

      // 클릭만 해서 선택한 경우나 캔버스 밖으로 놓아 제자리로 돌아간 경우는 움직인 게 아니다
      const moved = selected.value.some((o) => {
        const start = startPositions.value.get(o.id)
        return start && (start.x !== o.x || start.y !== o.y)
      })

      isDrag.value = false
      originalPos.value = null
      startPositions.value.clear()

      options.onEnd?.(moved)
    } catch (error) {
      console.error('DND pointerup 에러: ', error)
    } finally {
      document.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerup', onPointerUp)
    }
  }

  return { onPointerDown, isDrag, currentPoint }
}
