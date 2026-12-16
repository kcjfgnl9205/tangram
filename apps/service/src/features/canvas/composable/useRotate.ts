import { storeToRefs } from 'pinia'
import { useShapeRotate } from '@tangram/shared/canvas'
import { useCanvasStore } from '@/entities/canvas'
import { getCurrentCoordinates } from '@/shared/lib'

/**
 * 칠교놀이 조각 회전.
 *
 * 각도 계산과 45도 스냅은 공용 `useShapeRotate` 가 한다(펜토미노도 같은 걸 쓴다).
 * 여기서는 스토어 연결과 조작 횟수 기록만 얹는다.
 */
export function useRotate() {
  const canvasStore = useCanvasStore()
  const { selectedObjects } = storeToRefs(canvasStore)

  return useShapeRotate({
    selected: selectedObjects,
    toPoint: getCurrentCoordinates,
    onEnd: () => canvasStore.notifyActionEnd('rotate'),
  })
}
