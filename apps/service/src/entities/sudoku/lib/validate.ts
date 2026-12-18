/**
 * 판 상태를 읽는 순수 함수.
 *
 * **맞고 틀림은 화면이 모른다.** 정답은 서버에만 있고(`sudoku_finish`), 중복도
 * 짚어 주지 않는다 — 기호를 하나씩 눌러 표시가 바뀌는지 보면 풀지 않고도 답이
 * 나오기 때문이다. 같은 기호끼리 옅게 묶어 보여 주는 것까지가 거드는 선이다.
 */

/** 빈 칸이 하나도 없나 — 이때 서버에 채점을 맡긴다 */
export const isFilled = (values: number[]): boolean => values.every((v) => v !== 0)

/** 아직 쓰지 않은 값마다 몇 칸 남았는지 — 팔레트에서 다 쓴 기호를 흐리게 한다 */
export const remainingCounts = (values: number[], size: number): number[] => {
  const left = Array.from({ length: size + 1 }, () => size)
  left[0] = 0
  values.forEach((v) => {
    if (v !== 0 && left[v] !== undefined) left[v] -= 1
  })
  return left
}
