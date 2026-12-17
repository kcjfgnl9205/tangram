import { emptyValueOf, isSolved, movableIndexes, moveTile } from './board'
import { solveThree } from './solver3'

/**
 * 정답까지 가는 길 — **사람이 푸는 방식 그대로** 푼다.
 *
 * 최단 해를 찾지 않는다. 4×4 의 최단 해는 최악 80수를 찾는 탐색이라 브라우저에서
 * 몇 초~몇 분이 걸리고, 5×5 이상은 아예 불가능하다. 대신 윗줄 → 왼쪽 열 순으로
 * 판을 줄여 가다가 3×3 이 남으면 그때만 최단 탐색을 돌린다(경우의 수 18만).
 *
 * 돌려주는 값은 `moveTile` 에 그대로 넘기는 **칸 번호의 순서**다.
 */

const rowOf = (index: number, size: number) => Math.floor(index / size)
const colOf = (index: number, size: number) => index % size
const at = (r: number, c: number, size: number) => r * size + c

interface Work {
  state: number[]
  size: number
  moves: number[]
  /** 이미 맞춰 둔 칸 — 빈 칸이 지나가지 못한다 */
  frozen: Set<number>
}

const neighbors = (index: number, size: number): number[] => {
  const r = rowOf(index, size)
  const c = colOf(index, size)
  const out: number[] = []
  if (r > 0) out.push(index - size)
  if (r < size - 1) out.push(index + size)
  if (c > 0) out.push(index - 1)
  if (c < size - 1) out.push(index + 1)
  return out
}

const blankOf = (w: Work) => w.state.indexOf(emptyValueOf(w.size))

const push = (w: Work, cell: number) => {
  const next = moveTile(w.state, cell, w.size)
  if (!next) throw new Error('밀 수 없는 칸')
  w.state = next
  w.moves.push(cell)
}

/** 빈 칸을 target 까지 데려간다. frozen 과 blocked 는 지나가지 않는다 */
const moveBlank = (w: Work, target: number, blocked: Set<number>) => {
  const start = blankOf(w)
  if (start === target) return

  const prev = new Map<number, number>([[start, -1]])
  const queue = [start]
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i] as number
    for (const next of neighbors(cur, w.size)) {
      if (prev.has(next) || blocked.has(next) || w.frozen.has(next)) continue
      prev.set(next, cur)
      queue.push(next)
    }
    if (prev.has(target)) break
  }
  if (!prev.has(target)) throw new Error('빈 칸이 갈 길이 없다')

  const path: number[] = []
  for (let node = target; node !== start; node = prev.get(node) as number) path.push(node)
  path.reverse()
  for (const cell of path) push(w, cell)
}

/**
 * 조각을 한 칸 옮길 때 어디로 보낼지. 세로를 먼저 맞추되, 그쪽이 막혀 있으면 가로로 돈다.
 */
const stepToward = (w: Work, pos: number, target: number, blocked: Set<number>): number => {
  const n = w.size
  const dr = rowOf(target, n) - rowOf(pos, n)
  const dc = colOf(target, n) - colOf(pos, n)
  const vertical = dr === 0 ? -1 : pos + (dr > 0 ? n : -n)
  const horizontal = dc === 0 ? -1 : pos + (dc > 0 ? 1 : -1)
  const usable = (cell: number) => cell >= 0 && !w.frozen.has(cell) && !blocked.has(cell)

  if (usable(vertical)) return vertical
  if (usable(horizontal)) return horizontal
  throw new Error('조각이 갈 길이 없다')
}

/** 조각을 target 으로 옮긴다. frozen 과 keepOut 은 건드리지 않는다 */
const placeTile = (w: Work, value: number, target: number, keepOut?: Set<number>) => {
  const limit = w.size * w.size * 8
  for (let guard = 0; guard < limit; guard++) {
    const pos = w.state.indexOf(value)
    if (pos === target) return
    const blocked = new Set(keepOut)
    blocked.add(pos)
    const next = stepToward(w, pos, target, blocked)
    moveBlank(w, next, blocked)
    push(w, pos)
  }
  throw new Error('조각을 제자리로 못 옮겼다')
}

/**
 * 한 줄의 마지막 두 조각.
 *
 * 그냥 왼쪽부터 끼우면 막힌다 — 마지막 칸은 양옆이 모두 맞춰진 칸이라 조각이 들어갈
 * 틈이 없다. 그래서 **둘을 모퉁이와 그 아래에 세워 두고 한 번에 돌려 넣는다.**
 */
const finishRowPair = (w: Work, r: number) => {
  const n = w.size
  const cellA = at(r, n - 2, n)
  const cellB = at(r, n - 1, n)
  const cellC = at(r + 1, n - 1, n)

  if (w.state[cellA] !== cellA || w.state[cellB] !== cellB) {
    // 마지막 조각이 모퉁이 자리에 미리 들어앉아 있으면 돌려 넣을 자리가 없다
    if (w.state[cellB] === cellB) placeTile(w, cellB, at(r + 2, n - 2, n))
    placeTile(w, cellA, cellB)
    w.frozen.add(cellB)
    placeTile(w, cellB, cellC, new Set([cellA]))
    w.frozen.add(cellC)
    moveBlank(w, at(r + 1, n - 2, n), new Set())
    w.frozen.delete(cellB)
    w.frozen.delete(cellC)
    push(w, cellA)
    push(w, cellB)
    push(w, cellC)
  }
  w.frozen.add(cellA)
  w.frozen.add(cellB)
}

/** 한 열의 마지막 두 조각 — 줄과 같은 수법을 90도 돌린 것 */
const finishColumnPair = (w: Work, c: number) => {
  const n = w.size
  const cellA = at(n - 2, c, n)
  const cellB = at(n - 1, c, n)
  const cellC = at(n - 1, c + 1, n)

  if (w.state[cellA] !== cellA || w.state[cellB] !== cellB) {
    if (w.state[cellB] === cellB) placeTile(w, cellB, at(n - 2, c + 2, n))
    placeTile(w, cellA, cellB)
    w.frozen.add(cellB)
    placeTile(w, cellB, cellC, new Set([cellA]))
    w.frozen.add(cellC)
    moveBlank(w, at(n - 2, c + 1, n), new Set())
    w.frozen.delete(cellB)
    w.frozen.delete(cellC)
    push(w, cellA)
    push(w, cellB)
    push(w, cellC)
  }
  w.frozen.add(cellA)
  w.frozen.add(cellB)
}

const solveRow = (w: Work, r: number) => {
  for (let c = r; c <= w.size - 3; c++) {
    placeTile(w, at(r, c, w.size), at(r, c, w.size))
    w.frozen.add(at(r, c, w.size))
  }
  finishRowPair(w, r)
}

const solveColumn = (w: Work, c: number) => {
  for (let r = c + 1; r <= w.size - 3; r++) {
    placeTile(w, at(r, c, w.size), at(r, c, w.size))
    w.frozen.add(at(r, c, w.size))
  }
  finishColumnPair(w, c)
}

const reduce = (board: readonly number[], size: number): number[] => {
  const w: Work = { state: [...board], size, moves: [], frozen: new Set() }
  for (let k = 0; size - k > 3; k++) {
    solveRow(w, k)
    solveColumn(w, k)
  }
  w.moves.push(...solveThree(w.state, size))
  return w.moves
}

/**
 * 판을 몇 수 흔든다.
 *
 * 한 줄의 마지막 두 조각이 특정 모양으로 꼬이면 빈 칸이 막다른 칸에 갇혀 길이 없다.
 * 그때는 **처음부터 조금 다른 길로 다시 푼다.** 흔든 수도 실제로 민 수이므로
 * 앞에 붙여 돌려주면 답은 그대로 맞는다. seed 로만 움직여 결과가 늘 같다.
 */
const jiggle = (board: readonly number[], size: number, seed: number) => {
  const moves: number[] = []
  let state = [...board]
  let rng = (seed * 48271) % 2147483647
  let previous = -1

  for (let i = 0; i < seed + 2; i++) {
    rng = (rng * 48271) % 2147483647
    const options = movableIndexes(state, size).filter((cell) => cell !== previous)
    const cell = options[rng % options.length] as number
    previous = state.indexOf(emptyValueOf(size))
    state = moveTile(state, cell, size) as number[]
    moves.push(cell)
  }
  return { moves, state }
}

/** 흔들어 다시 풀어 보는 횟수. 한 번이 0.2ms 라 넉넉히 잡아도 사람이 느낄 틈이 없다 */
const ATTEMPTS = 64

export const solveBoard = (board: readonly number[], size: number): number[] => {
  if (isSolved(board)) return []

  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const lead = attempt === 0 ? { moves: [], state: [...board] } : jiggle(board, size, attempt)
    try {
      return [...lead.moves, ...reduce(lead.state, size)]
    } catch {
      // 이 길은 막혔다 — 다음 흔들기로 다시 본다
    }
  }
  throw new Error('정답을 찾지 못했다')
}
