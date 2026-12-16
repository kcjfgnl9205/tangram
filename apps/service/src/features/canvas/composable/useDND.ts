import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useShapeDrag } from '@tangram/shared/canvas'
import { useCanvasStore } from '@/entities/canvas'
import { getCurrentCoordinates, preloadSfx, sfx } from '@/shared/lib'

/**
 * 칠교놀이 조각 끌기.
 *
 * 끌기·스냅 자체는 공용 `useShapeDrag` 가 한다(펜토미노도 같은 걸 쓴다).
 * 여기서는 칠교만의 것 — 스토어 연결, 놓는 소리, 조작 횟수 기록 — 을 얹는다.
 */
export function useDND() {
  const canvasStore = useCanvasStore()
  const { objects, selectedObjects, mode, snapDistance } = storeToRefs(canvasStore)
  const isCreatePage = computed(() => mode.value === 'playground')

  preloadSfx('place')

  const drag = useShapeDrag({
    objects,
    selected: selectedObjects,
    toPoint: getCurrentCoordinates,
    snapDistance: () => snapDistance.value,
    // 관리자 생성 페이지에서만 꼭짓점–변 스냅 활성화
    includeEdgeSnap: () => isCreatePage.value,
    onEnd: (moved) => {
      if (moved) sfx.place()
      canvasStore.notifyActionEnd('move')
    },
  })

  return { onPointerDown: drag.onPointerDown }
}
