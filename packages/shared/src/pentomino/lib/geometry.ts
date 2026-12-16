import { PIECES, type PieceName } from './pieces'

/** 단위 격자 위의 점. 조각 안에서는 칸의 **중심** 좌표를 뜻한다 */
export type Vec = [number, number]

/**
 * 조각의 칸 중심 좌표 — 조각 한가운데가 원점(0,0)이 되도록 당긴다.
 * 칠교놀이와 같은 이유다: `rotate()` 는 원점을 축으로 도니까, 원점이 구석에 있으면
 * 회전할 때 조각이 멀리 날아간다.
 */
export function localCells(piece: PieceName): Vec[] {
  const cells = PIECES[piece]
  const rows = cells.map(([r]) => r)
  const cols = cells.map(([, c]) => c)
  const cy = (Math.min(...rows) + Math.max(...rows)) / 2
  const cx = (Math.min(...cols) + Math.max(...cols)) / 2
  return cells.map(([r, c]) => [c - cx, r - cy])
}

/** SVG `rotate(deg)` 와 같은 회전. 펜토미노는 90도 단위만 쓴다 */
export function rotateVec([x, y]: Vec, deg: number): Vec {
  const quarter = ((((deg % 360) + 360) % 360) / 90) | 0
  if (quarter === 1) return [-y, x]
  if (quarter === 2) return [-x, -y]
  if (quarter === 3) return [y, -x]
  return [x, y]
}
