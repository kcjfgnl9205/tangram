import { useCanvasStore } from '@/entities/canvas'
import { getSymmetricPoints } from '@tangram/shared/canvas'
import { storeToRefs } from 'pinia'

// 도형 기하는 공용 캔버스 패키지가 단일 출처다 (펜토미노도 같은 함수를 쓴다).
// 여기서 다시 내보내는 건 기존 `@/shared/lib` import 경로를 그대로 두기 위해서다.
export {
  getPath,
  getPathDistanceAttribute,
  getVertices,
  getSize,
  distPointPoint,
  distPointSegment,
  getCalculateRotation,
  snapAngle,
  getSymmetricPoints,
} from '@tangram/shared/canvas'

// 해당 엘리먼트 토글
export const toggleClassName = (id: string, className: string, flg: boolean = false) => {
  const element = document.getElementById(id) as unknown as SVGGraphicsElement
  if (element) element.classList.toggle(className, flg)
}

// svg위에서의 현재 좌표
// NOTE: 페이지에 아이콘/사이드바 등 다른 SVG 들이 있을 수 있으므로
// 반드시 `.canvas` 클래스로 칠교 캔버스 SVG 만 선택해야 한다.
// (안 그러면 첫 번째 SVG(아이콘) 의 좌표계로 매핑돼 드래그/회전 위치가 어긋남)
export const getCurrentCoordinates = (e: PointerEvent) => {
  const svg = document.querySelector<SVGSVGElement>('svg.canvas')
  if (svg) {
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(svg.getScreenCTM()?.inverse())
    return p
  }
}

// 오브젝트 수평 뒤집기
export const setSymmetryHorizontal = () => {
  const canvasStore = useCanvasStore()
  const { selectedObjects } = storeToRefs(canvasStore)
  for (const object of selectedObjects.value) {
    object.coordinates = object.coordinates.map((coordinate: number[]) =>
      getSymmetricPoints(coordinate, 'horizontal'),
    )
    object.rotate = 360 - object.rotate
  }
  canvasStore.notifyActionEnd('flip')
}

// 오브젝트 수직 뒤집기
export const setSymmetryVertical = () => {
  const canvasStore = useCanvasStore()
  const { selectedObjects } = storeToRefs(canvasStore)
  for (const object of selectedObjects.value) {
    object.coordinates = object.coordinates.map((coordinate: number[]) =>
      getSymmetricPoints(coordinate, 'vertical'),
    )
    object.rotate = 360 - object.rotate
  }
  canvasStore.notifyActionEnd('flip')
}

// 클립보드에 복사
export const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
  } catch (err) {
    console.error('복사 실패:', err)
  }
}
