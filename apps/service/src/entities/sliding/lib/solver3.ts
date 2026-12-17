/**
 * 마지막 3×3 — 여기서만 **최단 해**를 찾는다.
 *
 * 줄·열을 줄여 오는 수법은 마지막 3×3 에서는 통하지 않는다(남은 칸이 적어 조각을 돌릴 틈이 없다).
 * 대신 3×3 은 닿을 수 있는 배치가 181,440 개뿐이라 **완성 상태에서 거꾸로 한 번만** 너비 우선으로
 * 훑어 "여기서 완성까지 몇 수" 표를 만들어 둘 수 있다. 그 뒤로는 표를 따라 한 수씩 내려가기만
 * 하면 되므로 판을 몇 개 풀든 탐색 비용은 처음 한 번뿐이다.
 */

/** 오른쪽 아래 3×3 에 해당하는 칸 번호 9개 */
const regionCells = (size: number): number[] => {
  const start = size - 3
  const cells: number[] = []
  for (let r = start; r < size; r++) {
    for (let c = start; c < size; c++) cells.push(r * size + c)
  }
  return cells
}

/** 3×3 안에서 이웃한 자리끼리의 번호(0~8) */
const ADJACENT: number[][] = [
  [1, 3],
  [0, 2, 4],
  [1, 5],
  [0, 4, 6],
  [1, 3, 5, 7],
  [2, 4, 8],
  [3, 7],
  [4, 6, 8],
  [5, 7],
]

const STATES = 362_880 // 9!
const REACHABLE = STATES / 2 // 패리티 때문에 절반만 닿는다
const UNSEEN = 255 // 8퍼즐 최대 수는 31 이라 255 는 "아직 못 봄" 으로 쓸 수 있다
const FACTORIAL = [1, 1, 2, 6, 24, 120, 720, 5040, 40_320]

/** 배치를 0~362,879 의 번호 하나로 바꾼다(Lehmer code) — 표를 배열 한 줄로 쓰려고 */
const rankOf = (state: ArrayLike<number>, base = 0): number => {
  let rank = 0
  for (let i = 0; i < 9; i++) {
    let smaller = 0
    for (let j = i + 1; j < 9; j++) if (state[base + j]! < state[base + i]!) smaller += 1
    rank += smaller * FACTORIAL[8 - i]!
  }
  return rank
}

let table: Uint8Array | null = null

/** 완성 상태에서 거꾸로 훑어 "완성까지 몇 수" 표를 만든다. 앱 수명 동안 한 번만 돈다. */
const ensureTable = (): Uint8Array => {
  if (table) return table

  const depth = new Uint8Array(STATES).fill(UNSEEN)
  const queue = new Uint8Array(REACHABLE * 9)
  const queueDepth = new Uint8Array(REACHABLE)

  for (let i = 0; i < 9; i++) queue[i] = i
  depth[rankOf(queue)] = 0

  let tail = 1
  for (let head = 0; head < tail; head++) {
    const base = head * 9
    const hole = queue.subarray(base, base + 9).indexOf(8)
    const next = queueDepth[head]! + 1
    for (const slot of ADJACENT[hole]!) {
      const target = tail * 9
      queue.copyWithin(target, base, base + 9)
      queue[target + hole] = queue[base + slot]!
      queue[target + slot] = 8
      const rank = rankOf(queue, target)
      if (depth[rank] !== UNSEEN) continue
      depth[rank] = next
      queueDepth[tail] = next
      tail += 1
    }
  }

  table = depth
  return depth
}

export const solveThree = (board: readonly number[], size: number): number[] => {
  const cells = regionCells(size)
  const slotOf = new Map(cells.map((cell, index) => [cell, index]))
  const state = cells.map((cell) => {
    const slot = slotOf.get(board[cell]!)
    // 줄이기가 끝났다면 3×3 에는 이 아홉 칸의 조각만 남아 있어야 한다
    if (slot === undefined) throw new Error('3×3 밖의 조각이 남아 있다')
    return slot
  })
  const depth = ensureTable()
  let remaining = depth[rankOf(state)]!
  if (remaining === UNSEEN) throw new Error('3×3 을 풀 수 없다')

  const moves: number[] = []
  let current = state
  while (remaining > 0) {
    const hole = current.indexOf(8)
    const step = ADJACENT[hole]!.map((slot) => {
      const next = [...current]
      next[hole] = current[slot]!
      next[slot] = 8
      return { slot, next, depth: depth[rankOf(next)]! }
    }).find((candidate) => candidate.depth === remaining - 1)
    if (!step) throw new Error('3×3 길을 잃었다')
    moves.push(cells[step.slot]!)
    current = step.next
    remaining = step.depth
  }
  return moves
}
