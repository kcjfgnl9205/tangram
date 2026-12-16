import { getVertices } from './geometry'
import type { CanvasObject } from './types'

/**
 * 끌고 있는 도형이 다른 도형에 붙을 보정값을 찾는다 — 칠교놀이의 스냅 규칙 그대로다.
 * 격자가 아니라 **도형끼리만** 붙는다.
 */
export const findSnapOffset = (
  movingObj: CanvasObject,
  otherObjs: CanvasObject[],
  threshold = 10,
  includeEdgeSnap = false,
) => {
  const movingVertices = getVertices(movingObj)
  const candidates: { dx: number; dy: number; dist: number }[] = []

  for (const [mx, my] of movingVertices) {
    for (const other of otherObjs) {
      const otherVertices = getVertices(other)

      // 꼭짓점–변 (관리자 생성 페이지 전용)
      if (includeEdgeSnap) {
        for (let i = 0; i < otherVertices.length; i++) {
          const [x1, y1] = otherVertices[i] as [number, number]
          const [x2, y2] = otherVertices[(i + 1) % otherVertices.length] as [number, number]

          // 투영점 찾기
          const [vx, vy] = [x2 - x1, y2 - y1]
          const [wx, wy] = [mx - x1, my - y1]
          const [c1, c2] = [vx * wx + vy * wy, vx * vx + vy * vy]
          let [qx, qy] = [x1, y1]

          if (c1 <= 0) {
            qx = x1
            qy = y1
          } else if (c2 <= c1) {
            qx = x2
            qy = y2
          } else {
            const t = c1 / c2
            qx = x1 + t * vx
            qy = y1 + t * vy
          }

          const d = Math.hypot(mx - qx, my - qy)
          if (d <= threshold) candidates.push({ dx: qx - mx, dy: qy - my, dist: d })
        }
      }

      // 꼭짓점–꼭짓점
      for (const [ox, oy] of otherVertices) {
        const d = Math.hypot(mx - ox, my - oy)
        if (d <= threshold) candidates.push({ dx: ox - mx, dy: oy - my, dist: d - 10 })
      }
    }
  }

  if (!candidates.length) return null
  candidates.sort((a, b) => a.dist - b.dist)
  return candidates[0] ?? null
}
