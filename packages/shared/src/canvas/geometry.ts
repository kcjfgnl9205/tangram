import type { CanvasObject, Point } from './types'

/** 다각형 꼭짓점을 잇는 path 경로 */
export const getPathDistanceAttribute = (arr: number[][]) =>
  arr.reduce((acc, [x, y], index) => (index === 0 ? `M${x},${y}` : `${acc} L${x},${y}`), '') + ' Z'

/** 꼭짓점으로 패스를 그린다 */
export const getPath = (coordinates: number[][]) => getPathDistanceAttribute(coordinates)

/** 도형의 회전·이동이 반영된 꼭짓점 좌표 (스냅 판정에 쓴다) */
export const getVertices = (object: CanvasObject): [number, number][] => {
  const rad = ((object.rotate ?? 0) * Math.PI) / 180
  return object.coordinates.map(([x, y]) => {
    const px = x as number
    const py = y as number
    return [
      px * Math.cos(rad) - py * Math.sin(rad) + object.x,
      px * Math.sin(rad) + py * Math.cos(rad) + object.y,
    ]
  })
}

/** 좌표들의 경계 상자 */
export const getSize = (coordinates: number[][]) => {
  if (!coordinates.length) return { x: 0, y: 0, width: 0, height: 0 }
  const xs = coordinates.map(([x]) => x as number)
  const ys = coordinates.map(([, y]) => y as number)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return { x: minX, y: minY, width: Math.max(...xs) - minX, height: Math.max(...ys) - minY }
}

/** 두 점 사이의 거리 */
export const distPointPoint = (point1: Point, point2: Point) =>
  Math.hypot(point1.x - point2.x, point1.y - point2.y)

/** 한 점과 선분 사이의 최단 거리 */
export const distPointSegment = (point: Point, point1: Point, point2: Point) => {
  const [vx, vy] = [point2.x - point1.x, point2.y - point1.y]
  const [wx, wy] = [point.x - point1.x, point.y - point1.y]
  const c1 = vx * wx + vy * wy
  if (c1 <= 0) return Math.hypot(point.x - point1.x, point.y - point1.y)
  const c2 = vx * vx + vy * vy
  if (c2 <= c1) return Math.hypot(point.x - point2.x, point.y - point2.y)
  const t = c1 / c2
  return Math.hypot(point.x - (point1.x + t * vx), point.y - (point1.y + t * vy))
}

/** 중심에서 포인터로 향하는 각도 (12시가 0도, 시계방향) */
export const getCalculateRotation = (point1: Point, point2: Point) => {
  const angleDeg = (Math.atan2(point2.x - point1.x, -(point2.y - point1.y)) * 180) / Math.PI
  return Math.round(angleDeg < 0 ? angleDeg + 360 : angleDeg)
}

/** 45도 눈금에 붙인다 — 칠교놀이용. 눈금에서 5도 넘게 떨어져 있으면 그대로 둔다 */
export const snapAngle = (angle: number) => {
  const snapPoints = [0, 45, 90, 135, 180, 225, 270, 315, 360]
  const tolerance = 5
  for (const snap of snapPoints) {
    if (Math.abs(angle - snap) <= tolerance) return snap
  }
  return angle
}

/** 90도 눈금에 붙인다 — 펜토미노용. 칸이 맞아야 하므로 중간 각도를 허용하지 않는다 */
export const snapRightAngle = (angle: number) => (Math.round(angle / 90) * 90) % 360

/** x·y축 대칭 좌표 */
export function getSymmetricPoints(
  [x, y]: number[],
  type: 'horizontal' | 'vertical',
  [cx, cy] = [0, 0],
) {
  if (type === 'horizontal') return [2 * (cx as number) - (x as number), y as number]
  return [x as number, 2 * (cy as number) - (y as number)]
}

/**
 * 포인터 위치를 캔버스 SVG 좌표계로 옮긴다.
 * svg 를 인자로 받는다 — 전역에서 찾으면 아이콘 SVG 를 집어 좌표가 어긋난다.
 */
export function toCanvasPoint(svg: SVGSVGElement | null | undefined, event: PointerEvent) {
  const ctm = svg?.getScreenCTM()
  if (!svg || !ctm) return null
  const point = svg.createSVGPoint()
  point.x = event.clientX
  point.y = event.clientY
  return point.matrixTransform(ctm.inverse())
}
