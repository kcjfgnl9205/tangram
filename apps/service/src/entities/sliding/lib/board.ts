/**
 * 슬라이딩 퍼즐 판 — 순수 계산만 둔다(부수효과 없음).
 *
 * 판은 길이 size*size 의 숫자 배열이고, 각 값은 **그 조각의 원래 자리**다.
 * 완성 상태는 [0, 1, 2, …] 이므로 `board[i] === i` 가 곧 제자리라는 뜻이고,
 * 그림을 깔 때도 값이 그대로 잘라 보여 줄 위치가 된다.
 *
 * 마지막 값(size*size-1)이 빈 칸이다.
 */

/** 빈 칸을 가리키는 값 */
export const emptyValueOf = (size: number) => size * size - 1

export const createSolved = (size: number): number[] =>
  Array.from({ length: size * size }, (_, i) => i)

export const isSolved = (board: readonly number[]): boolean =>
  board.every((value, index) => value === index)

/** 빈 칸과 맞닿아 있어 밀 수 있는 칸들의 위치 */
export const movableIndexes = (board: readonly number[], size: number): number[] => {
  const blank = board.indexOf(emptyValueOf(size))
  if (blank < 0) return []

  const row = Math.floor(blank / size)
  const col = blank % size
  const candidates = [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ] as const

  return candidates
    .filter(([r, c]) => r >= 0 && r < size && c >= 0 && c < size)
    .map(([r, c]) => r * size + c)
}

/**
 * 한 칸을 빈 칸 쪽으로 민다. 밀 수 없는 칸이면 `null` —
 * 호출부가 "아무 일도 없었다" 를 이동 횟수에 세지 않게 하려고 예외 대신 null 을 쓴다.
 */
export const moveTile = (
  board: readonly number[],
  index: number,
  size: number,
): number[] | null => {
  if (!movableIndexes(board, size).includes(index)) return null

  const blank = board.indexOf(emptyValueOf(size))
  const next = [...board]
  next[blank] = board[index] as number
  next[index] = emptyValueOf(size)
  return next
}

/**
 * 섞기 — **완성 상태에서 거꾸로 무작위로 밀어** 만든다.
 *
 * 값을 통째로 뒤섞으면 절반은 영영 풀리지 않는 배치가 된다(15퍼즐의 패리티).
 * 합법적인 이동만 거쳐 오면 되돌아갈 길이 반드시 남는다.
 *
 * 바로 전에 민 칸을 다시 밀면 제자리로 돌아와 헛걸음이 되므로 그 칸은 뺀다.
 */
export const shuffleBoard = (size: number, random: () => number = Math.random): number[] => {
  const steps = size * size * 20

  for (let attempt = 0; attempt < 10; attempt++) {
    let board = createSolved(size)
    let previous = -1

    for (let i = 0; i < steps; i++) {
      const options = movableIndexes(board, size).filter((index) => index !== previous)
      const picked = options[Math.floor(random() * options.length)] as number
      previous = board.indexOf(emptyValueOf(size))
      board = moveTile(board, picked, size) as number[]
    }

    if (!isSolved(board)) return board
  }

  // 열 번 다 완성 상태로 돌아올 확률은 사실상 0이지만, 그래도 섞인 판을 돌려준다
  return moveTile(createSolved(size), movableIndexes(createSolved(size), size)[0] as number, size) as number[]
}
