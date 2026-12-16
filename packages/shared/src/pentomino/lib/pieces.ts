/**
 * 펜토미노 12종 — 정사각형 5개를 이어 붙인 서로 다른 모양은 수학적으로 이 12가지뿐이다.
 * 이름(F I L N P T U V W X Y Z)도 표준이라 임의로 바꾸지 않는다.
 *
 * 좌표는 [행, 열] 이고 좌상단 기준이다. 그림은 pieces.spec 대신 주석으로 남긴다 —
 * 좌표만 보면 어떤 모양인지 읽히지 않아서다.
 */
export type Cell = readonly [number, number]
export type PieceName = 'F' | 'I' | 'L' | 'N' | 'P' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y' | 'Z'

export const PIECES: Record<PieceName, readonly Cell[]> = {
  /** .##  */ F: [
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
  /** #    */ I: [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [4, 0],
  ],
  /** #    */ L: [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [3, 1],
  ],
  /** .#   */ N: [
    [0, 1],
    [1, 1],
    [2, 0],
    [2, 1],
    [3, 0],
  ],
  /** ##   */ P: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
    [2, 0],
  ],
  /** ###  */ T: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
    [2, 1],
  ],
  /** #.#  */ U: [
    [0, 0],
    [0, 2],
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  /** #    */ V: [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
    [2, 2],
  ],
  /** ##   */ W: [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [2, 2],
  ],
  /** .#.  */ X: [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, 2],
    [2, 1],
  ],
  /** .#   */ Y: [
    [0, 1],
    [1, 0],
    [1, 1],
    [2, 1],
    [3, 1],
  ],
  /** ##   */ Z: [
    [0, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [2, 2],
  ],
}

export const PIECE_NAMES = Object.keys(PIECES) as PieceName[]

/** 조각이 차지하는 칸 수 — 펜토미노는 정의상 늘 5다 */
export const PIECE_SIZE = 5

/** 좌상단을 (0,0) 으로 당겨 비교 가능한 형태로 만든다 */
const normalize = (cells: readonly Cell[]): Cell[] => {
  const minRow = Math.min(...cells.map(([r]) => r))
  const minCol = Math.min(...cells.map(([, c]) => c))
  return cells
    .map(([r, c]) => [r - minRow, c - minCol] as Cell)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
}

const key = (cells: readonly Cell[]) => cells.map(([r, c]) => `${r},${c}`).join(' ')

/**
 * 회전 4가지 × 뒤집기 2가지. 대칭인 조각은 중복이 걸러져 더 적다 —
 * X 는 1가지, I 는 2가지, 12종 전체를 합하면 63가지다.
 */
export const orientationsOf = (cells: readonly Cell[]): Cell[][] => {
  const seen = new Map<string, Cell[]>()
  let current = cells.map(([r, c]) => [r, c] as Cell)

  for (let turn = 0; turn < 4; turn++) {
    current = current.map(([r, c]) => [c, -r] as Cell) // 90도 회전
    for (const variant of [current, current.map(([r, c]) => [r, -c] as Cell)]) {
      const shape = normalize(variant)
      seen.set(key(shape), shape)
    }
  }
  return [...seen.values()]
}

/** 조각별 방향 목록 — 매번 다시 계산하지 않도록 한 번만 만든다 */
export const ORIENTATIONS: Record<PieceName, Cell[][]> = Object.fromEntries(
  PIECE_NAMES.map((name) => [name, orientationsOf(PIECES[name])]),
) as Record<PieceName, Cell[][]>

export type Rotation = 0 | 1 | 2 | 3

/**
 * 조각을 좌우로 뒤집고 90도씩 돌린 모양. 좌상단이 (0,0) 이 되도록 당겨서 돌려준다.
 *
 * ORIENTATIONS 와 달리 중복을 걸러내지 않는다 — 에디터에서 R 을 네 번 누르면
 * 제자리로 돌아와야 하는데, 대칭 조각이라고 방향이 하나로 줄어 버리면 "안 돌아간다" 로 보인다.
 */
export function shapeOf(piece: PieceName, rotation: Rotation, flipped: boolean): Cell[] {
  let cells = PIECES[piece].map(([r, c]) => [r, c] as Cell)
  if (flipped) cells = cells.map(([r, c]) => [r, -c] as Cell)
  for (let turn = 0; turn < rotation; turn++) cells = cells.map(([r, c]) => [c, -r] as Cell)
  return normalize(cells)
}

export const shapeKey = (cells: readonly Cell[]) => key(normalize(cells))

/** 조각이 차지하는 칸 수 — [높이, 너비] */
export function sizeOf(cells: readonly Cell[]): [number, number] {
  return [Math.max(...cells.map(([r]) => r)) + 1, Math.max(...cells.map(([, c]) => c)) + 1]
}

/**
 * 칸 목록만 있는 모양이 어떤 회전·반전인지 되짚는다.
 * 풀이기가 돌려준 배치를 에디터의 조각으로 되살릴 때 쓴다 — 풀이기는 칸만 알고
 * "몇 도 돌린 건지" 는 모르기 때문이다.
 */
export function locate(
  piece: PieceName,
  cells: readonly Cell[],
): { rotation: Rotation; flipped: boolean; row: number; col: number } | null {
  const target = shapeKey(cells)
  const row = Math.min(...cells.map(([r]) => r))
  const col = Math.min(...cells.map(([, c]) => c))
  for (const flipped of [false, true]) {
    for (const rotation of [0, 1, 2, 3] as Rotation[]) {
      if (key(shapeOf(piece, rotation, flipped)) === target) return { rotation, flipped, row, col }
    }
  }
  return null
}
