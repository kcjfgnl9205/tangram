import type { PieceName } from './pieces'

/**
 * 펜토미노 12조각의 윤곽 좌표 — 칠교놀이 `TangramObject.getInitCoordinates()` 와 같은 방식이다.
 *
 * 한 칸 크기 `size` 하나에서 파생되고(`u` = 한 칸, `h` = 반 칸), 좌표는 **조각 한가운데가
 * 원점**이 되도록 잡혀 있다. `rotate()` 는 원점을 축으로 돌기 때문에, 원점이 구석에 있으면
 * 회전할 때 조각이 날아간다.
 *
 * 꼭짓점은 칸 경계를 따라가는 실제 윤곽이다 — 칸을 따로 그리지 않아도 모양이 나온다.
 * 넓이는 12조각 모두 정확히 다섯 칸이고, 모서리만 맞닿아 윤곽이 갈라지는 자리는 없다.
 */
export const PENTOMINO_SIZE = 60

export function getInitCoordinates(type: PieceName, size: number = PENTOMINO_SIZE): number[][] {
  const u = size
  const h = size / 2

  switch (type) {
    case 'F':
      return [
        [-h, -3 * h],
        [3 * h, -3 * h],
        [3 * h, -h],
        [h, -h],
        [h, 3 * h],
        [-h, 3 * h],
        [-h, h],
        [-3 * h, h],
        [-3 * h, -h],
        [-h, -h],
      ]
    case 'I':
      return [
        [-h, -5 * h],
        [h, -5 * h],
        [h, 5 * h],
        [-h, 5 * h],
      ]
    case 'L':
      return [
        [-u, -2 * u],
        [0, -2 * u],
        [0, u],
        [u, u],
        [u, 2 * u],
        [-u, 2 * u],
      ]
    case 'N':
      return [
        [0, -2 * u],
        [u, -2 * u],
        [u, u],
        [0, u],
        [0, 2 * u],
        [-u, 2 * u],
        [-u, 0],
        [0, 0],
      ]
    case 'P':
      return [
        [-u, -3 * h],
        [u, -3 * h],
        [u, h],
        [0, h],
        [0, 3 * h],
        [-u, 3 * h],
      ]
    case 'T':
      return [
        [-3 * h, -3 * h],
        [3 * h, -3 * h],
        [3 * h, -h],
        [h, -h],
        [h, 3 * h],
        [-h, 3 * h],
        [-h, -h],
        [-3 * h, -h],
      ]
    case 'U':
      return [
        [-3 * h, -u],
        [-h, -u],
        [-h, 0],
        [h, 0],
        [h, -u],
        [3 * h, -u],
        [3 * h, u],
        [-3 * h, u],
      ]
    case 'V':
      return [
        [-3 * h, -3 * h],
        [-h, -3 * h],
        [-h, h],
        [3 * h, h],
        [3 * h, 3 * h],
        [-3 * h, 3 * h],
      ]
    case 'W':
      return [
        [-3 * h, -3 * h],
        [-h, -3 * h],
        [-h, -h],
        [h, -h],
        [h, h],
        [3 * h, h],
        [3 * h, 3 * h],
        [-h, 3 * h],
        [-h, h],
        [-3 * h, h],
      ]
    case 'X':
      return [
        [-h, -3 * h],
        [h, -3 * h],
        [h, -h],
        [3 * h, -h],
        [3 * h, h],
        [h, h],
        [h, 3 * h],
        [-h, 3 * h],
        [-h, h],
        [-3 * h, h],
        [-3 * h, -h],
        [-h, -h],
      ]
    case 'Y':
      return [
        [0, -2 * u],
        [u, -2 * u],
        [u, 2 * u],
        [0, 2 * u],
        [0, 0],
        [-u, 0],
        [-u, -u],
        [0, -u],
      ]
    default:
      return [
        [-3 * h, -3 * h],
        [h, -3 * h],
        [h, h],
        [3 * h, h],
        [3 * h, 3 * h],
        [-h, 3 * h],
        [-h, -h],
        [-3 * h, -h],
      ]
  }
}

/**
 * 조각 색 — **테마가 정한다**(`--theme-pentomino-f` … `-z`).
 * 변수를 정의하지 않은 앱(어드민)에서는 아래 기본 팔레트로 떨어진다.
 */
export const FALLBACK_FILL: Record<PieceName, string> = {
  F: '#F97316',
  I: '#3B82F6',
  L: '#22C55E',
  N: '#A855F7',
  P: '#EC4899',
  T: '#14B8A6',
  U: '#EAB308',
  V: '#EF4444',
  W: '#8B5CF6',
  X: '#06B6D4',
  Y: '#84CC16',
  Z: '#F43F5E',
}

export function getInitFill(type: PieceName): string {
  return `var(--theme-pentomino-${type.toLowerCase()}, ${FALLBACK_FILL[type]})`
}
