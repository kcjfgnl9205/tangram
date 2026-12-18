/**
 * 격자 좌표 계산 — 순수 함수만 둔다(부수효과 없음).
 *
 * 칸 번호는 **0부터** 센다. 서버는 1부터 세므로(substr) RPC 경계에서만 ±1 한다 —
 * 그 변환은 `api/sudoku.ts` 한 곳에서만 일어난다.
 *
 * 저장 형식은 `size*size` 길이의 문자열이고 빈 칸은 '.' 이다. 모든 단계가 9 이하라
 * 한 칸이 한 글자로 들어간다.
 */

/** 판의 생김새 — 레벨에서 그대로 온다 */
export interface SudokuGeometry {
  size: number
  boxRows: number
  boxCols: number
}

/** '1.3.' → [1, 0, 3, 0] */
export const parseGrid = (text: string): number[] =>
  [...text].map((ch) => (ch === '.' ? 0 : Number(ch)))

/** [1, 0, 3, 0] → '1.3.' */
export const serializeGrid = (values: number[]): string =>
  values.map((v) => (v === 0 ? '.' : String(v))).join('')

export const rowOf = (index: number, size: number): number => Math.floor(index / size)
export const colOf = (index: number, size: number): number => index % size

/**
 * 고른 칸이 속한 박스의 칸들(자기 자신 포함).
 *
 * 가로줄·세로줄까지 함께 깔면 판의 1/4 가 물들어 어디를 보라는 건지 되레 흐려진다.
 * 박스 하나만 띄우면 "지금 이 묶음을 본다" 가 한눈에 읽힌다.
 */
export const boxCellsOf = (index: number, g: SudokuGeometry): number[] => {
  const top = Math.floor(rowOf(index, g.size) / g.boxRows) * g.boxRows
  const left = Math.floor(colOf(index, g.size) / g.boxCols) * g.boxCols
  const cells: number[] = []

  for (let r = top; r < top + g.boxRows; r += 1) {
    for (let c = left; c < left + g.boxCols; c += 1) cells.push(r * g.size + c)
  }
  return cells
}

/** 칸이 박스 경계에 닿아 있는지 — 굵은 선을 어디에 그을지 */
export const boxEdges = (index: number, g: SudokuGeometry) => ({
  top: rowOf(index, g.size) % g.boxRows === 0,
  left: colOf(index, g.size) % g.boxCols === 0,
  bottom: rowOf(index, g.size) % g.boxRows === g.boxRows - 1,
  right: colOf(index, g.size) % g.boxCols === g.boxCols - 1,
})

/**
 * 칸 하나가 그을 오른쪽·아래 선.
 *
 * 선은 세 단계다 — 판 바깥 3px(ink-2) · 박스 경계 2px(ink-3) · 그 안 1px(line).
 * 바깥이 가장 세야 판이 어디서 끝나는지 먼저 읽힌다. 바깥은 감싸는 요소가 긋므로
 * 마지막 행·열은 여기서 긋지 않는다.
 *
 * 클래스 문자열이지만 `ui` 가 아니라 여기 둔다 — **시작 전 빈 판과 실제 판이 같은
 * 선을 그어야** 시작을 눌러도 판이 달라 보이지 않기 때문이다.
 */
export const boxBorderClass = (index: number, g: SudokuGeometry): string[] => {
  const edge = boxEdges(index, g)
  const lastCol = colOf(index, g.size) === g.size - 1
  const lastRow = rowOf(index, g.size) === g.size - 1
  return [
    lastCol ? '' : edge.right ? 'border-r-2 border-r-ink-3' : 'border-r border-r-line',
    lastRow ? '' : edge.bottom ? 'border-b-2 border-b-ink-3' : 'border-b border-b-line',
  ]
}
