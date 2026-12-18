/**
 * 기호 — 레벨마다 고정한다(docs/sudoku-design.md 3절).
 *
 *   4×4 · 6×6 → 모양   글자를 모르는 아이도 풀 수 있다
 *   9×9        → 숫자   이 단계에 올라올 무렵이면 숫자를 읽는다
 *
 * **생성기도 채점도 기호를 모른다.** 서버는 끝까지 정수 1..n 으로만 다루고,
 * 기호는 이 파일에서만 붙는다. 그래서 표기를 바꿔도 DB 는 건드리지 않는다.
 */

export type SudokuSymbolSet = 'shape' | 'number'

export interface SudokuShape {
  /** i18n 키의 꼬리 — `sudoku.shape.<key>` 로 읽어 스크린리더에 준다 */
  key: string
  /** 24×24 viewBox 기준 */
  path: string
  color: string
}

/**
 * 1..6 매핑의 기준 순서. 화면·팔레트·인쇄 PDF 가 **모두 이 순서**를 써야 한다.
 * 4×4 는 앞의 넷(원·삼각형·사각형·별)만 쓴다 — 윤곽이 가장 뚜렷한 넷이다.
 *
 * 색은 디자인 토큰을 쓰지 않고 여기에 고정한다. 토큰은 테마(모던 파스텔 ·
 * 비비드 바우하우스 · 노르딕 뮤트)를 따라 바뀌는데, 스도쿠는 여섯이 서로 확실히
 * 구분되는 것이 정답률에 직결돼서 테마를 따라가면 안 된다. 색은 어디까지나
 * 거들 뿐이고 **윤곽만으로도 구분된다** — 흑백 인쇄와 색각 이상을 위해서다.
 */
export const SUDOKU_SHAPES: readonly SudokuShape[] = [
  { key: 'circle', color: '#E5484D', path: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18Z' },
  { key: 'triangle', color: '#F5A524', path: 'M12 2.6 21.6 20.4 2.4 20.4Z' },
  { key: 'square', color: '#30A46C', path: 'M4 4h16v16H4Z' },
  {
    key: 'star',
    color: '#0090FF',
    path: 'M12 2.2 14.95 9.4 22.6 10 16.75 15 18.6 22.5 12 18.4 5.4 22.5 7.25 15 1.4 10 9.05 9.4Z',
  },
  {
    key: 'heart',
    // 위쪽 파임을 깊게 준다 — 얕으면 작은 칸에서 마름모와 섞인다
    color: '#8E4EC6',
    path: 'M12 21.4C12 21.4 2.4 14.9 2.4 8.5 2.4 5.1 5 2.9 7.9 2.9c1.9 0 3.4 1.2 4.1 2.8.7-1.6 2.2-2.8 4.1-2.8 2.9 0 5.5 2.2 5.5 5.6 0 6.4-9.6 12.9-9.6 12.9Z',
  },
  // 하트보다 좁고 길게 — 둘 다 마름모꼴 실루엣이라 폭으로 가른다
  { key: 'diamond', color: '#00A2C7', path: 'M12 1.6 18.4 12 12 22.4 5.6 12Z' },
] as const

/** 그 값의 모양. 값은 1부터이고 0(빈 칸)은 없다. */
export const shapeOf = (value: number): SudokuShape | null => SUDOKU_SHAPES[value - 1] ?? null

/**
 * 스크린리더·툴팁에 읽힐 이름. 모양은 번역 키를 거치고 숫자는 그대로다.
 * 움직임이나 색만으로 상태를 알리지 않기 위한 장치이기도 하다(rules/35).
 */
export const symbolLabelKey = (value: number, set: SudokuSymbolSet): string | null => {
  if (value === 0) return null
  if (set === 'number') return null
  const shape = shapeOf(value)
  return shape ? `sudoku.shape.${shape.key}` : null
}
