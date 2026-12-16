import type { Polygon } from 'polygon-clipping'
import type { CanvasObject } from '@tangram/shared/canvas'

// 조각 local 좌표 → world 좌표 polygon 변환 (translate + rotate 적용)
// 칠교 CommonObject 와 펜토미노 조각이 둘 다 CanvasObject 를 만족한다 — 둘이 같은 채점을 쓴다
export const pieceToPolygon = (piece: CanvasObject): Polygon => {
  const rad = (piece.rotate * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const ring = piece.coordinates.map(([lx, ly]) => {
    const rx = lx * cos - ly * sin
    const ry = lx * sin + ly * cos
    return [rx + piece.x, ry + piece.y] as [number, number]
  })
  return [ring]
}
