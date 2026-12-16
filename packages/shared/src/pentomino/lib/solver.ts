import { ORIENTATIONS, PIECE_NAMES, PIECE_SIZE, type Cell, type PieceName } from './pieces'

/** 한 조각이 놓인 자리 — 조각 이름과 차지한 칸 번호(행*cols+열) */
export interface Placement {
  piece: PieceName
  cells: number[]
}

export interface Board {
  rows: number
  cols: number
  /** 채워야 하는 칸(true). 비워 둘 칸(구멍)은 false */
  filled: boolean[]
}

/**
 * 풀이 탐색은 "가장 먼저 비어 있는 칸부터 메운다" 는 가지치기를 쓴다.
 * 그 칸은 어차피 누군가 덮어야 하므로, 그 칸을 덮는 배치만 보면 중복 순서를 통째로 건너뛴다.
 *
 * steps 예산을 두는 이유 — 어떤 판은 답이 아예 없고, 그걸 알아내려면 전부 뒤져야 한다.
 * 브라우저에서 그러면 화면이 멈추므로 예산을 넘기면 '모름' 으로 돌려준다.
 */
const DEFAULT_BUDGET = 2_000_000

export type SolveResult =
  | { status: 'solved'; placements: Placement[]; steps: number }
  | { status: 'unsolvable'; steps: number }
  | { status: 'timeout'; steps: number }

/** 보드 위에서 한 조각의 모든 놓을 자리를 칸 번호 배열로 미리 구한다 */
function placementsFor(board: Board, piece: PieceName): number[][] {
  const result: number[][] = []
  for (const shape of ORIENTATIONS[piece]) {
    const height = Math.max(...shape.map(([r]) => r)) + 1
    const width = Math.max(...shape.map(([, c]) => c)) + 1
    for (let top = 0; top + height <= board.rows; top++) {
      for (let left = 0; left + width <= board.cols; left++) {
        const cells = toCells(board, shape, top, left)
        if (cells) result.push(cells)
      }
    }
  }
  return result
}

function toCells(board: Board, shape: Cell[], top: number, left: number): number[] | null {
  const cells: number[] = []
  for (const [r, c] of shape) {
    const index = (top + r) * board.cols + (left + c)
    if (!board.filled[index]) return null
    cells.push(index)
  }
  return cells
}

/**
 * 주어진 조각들로 판을 정확히 덮는 배치를 하나 찾는다.
 * 조각은 한 번씩만 쓴다 — 칠교놀이처럼 "조각 세트가 곧 문제" 이기 때문이다.
 */
export function solve(board: Board, pieces: PieceName[], budget = DEFAULT_BUDGET): SolveResult {
  const targets = board.filled.reduce((n, on) => (on ? n + 1 : n), 0)
  if (targets !== pieces.length * PIECE_SIZE) return { status: 'unsolvable', steps: 0 }

  // 칸별로 "그 칸을 덮는 배치" 를 미리 묶어 둔다 — 탐색 중 매번 훑지 않으려고
  const byCell = new Map<number, { piece: PieceName; cells: number[] }[]>()
  for (const piece of pieces) {
    for (const cells of placementsFor(board, piece)) {
      for (const cell of cells) {
        const bucket = byCell.get(cell) ?? []
        bucket.push({ piece, cells })
        byCell.set(cell, bucket)
      }
    }
  }

  const covered = new Uint8Array(board.rows * board.cols)
  const used = new Set<PieceName>()
  const stack: Placement[] = []
  let steps = 0
  let exhausted = true

  const firstEmpty = () => board.filled.findIndex((on, i) => on && !covered[i])

  function search(): boolean {
    if (steps++ > budget) {
      exhausted = false
      return false
    }
    const cell = firstEmpty()
    if (cell === -1) return true

    for (const { piece, cells } of byCell.get(cell) ?? []) {
      if (used.has(piece) || cells.some((i) => covered[i])) continue
      used.add(piece)
      for (const i of cells) covered[i] = 1
      stack.push({ piece, cells })

      if (search()) return true

      stack.pop()
      for (const i of cells) covered[i] = 0
      used.delete(piece)
      if (!exhausted) return false
    }
    return false
  }

  if (search()) return { status: 'solved', placements: [...stack], steps }
  return { status: exhausted ? 'unsolvable' : 'timeout', steps }
}

/**
 * 조각 세트를 고르지 않고 판만 그렸을 때 — 12종 중 필요한 개수를 골라 가며 답이 있는 조합을 찾는다.
 * 앞쪽 조각부터 시도하므로 결과가 매번 같다. 도안을 저장해 두면 플레이어가 늘 같은 세트를 받는다.
 */
export function findPieceSet(board: Board, budget = DEFAULT_BUDGET): SolveResult {
  const targets = board.filled.reduce((n, on) => (on ? n + 1 : n), 0)
  if (targets === 0 || targets % PIECE_SIZE !== 0) return { status: 'unsolvable', steps: 0 }
  const need = targets / PIECE_SIZE
  if (need > PIECE_NAMES.length) return { status: 'unsolvable', steps: 0 }

  let steps = 0
  let timedOut = false
  for (const combo of combinations(PIECE_NAMES, need)) {
    const result = solve(board, combo, budget - steps)
    steps += result.steps
    if (result.status === 'solved') return { ...result, steps }
    if (result.status === 'timeout') {
      timedOut = true
      break
    }
  }
  return { status: timedOut ? 'timeout' : 'unsolvable', steps }
}

function* combinations<T>(items: readonly T[], pick: number): Generator<T[]> {
  if (pick === 0) {
    yield []
    return
  }
  for (let i = 0; i <= items.length - pick; i++) {
    for (const rest of combinations(items.slice(i + 1), pick - 1)) {
      yield [items[i] as T, ...rest]
    }
  }
}

/** 칠교놀이와 달리 떨어진 섬이 있으면 풀 수 없다 — 그리는 중에 바로 알려 주려고 따로 둔다 */
export function countRegions(board: Board): number {
  const seen = new Uint8Array(board.filled.length)
  let regions = 0
  for (let start = 0; start < board.filled.length; start++) {
    if (!board.filled[start] || seen[start]) continue
    regions++
    const queue = [start]
    seen[start] = 1
    while (queue.length) {
      const at = queue.pop() as number
      const row = Math.floor(at / board.cols)
      const col = at % board.cols
      const neighbors = [
        [row - 1, col],
        [row + 1, col],
        [row, col - 1],
        [row, col + 1],
      ]
      for (const [r, c] of neighbors as [number, number][]) {
        if (r < 0 || c < 0 || r >= board.rows || c >= board.cols) continue
        const index = r * board.cols + c
        if (!board.filled[index] || seen[index]) continue
        seen[index] = 1
        queue.push(index)
      }
    }
  }
  return regions
}
