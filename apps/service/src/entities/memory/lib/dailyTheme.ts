const DAY_MS = 86_400_000
/** 그림 맞추기·스도쿠의 '오늘' 과 같은 한국 시간 자정에 바뀐다 */
const KST_OFFSET_MS = 9 * 3_600_000

/** 같은 입력이면 어느 기기에서나 같은 값 — 모두가 같은 날 같은 테마를 본다 */
const hash = (text: string) => {
  let h = 2166136261
  for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  return (h ^ (h >>> 16)) >>> 0
}

const shuffled = (ids: readonly number[], round: number) =>
  [...ids].sort((a, b) => hash(`${round}:${a}`) - hash(`${round}:${b}`) || a - b)

/**
 * 오늘의 테마. 날마다 따로 뽑으면 같은 테마가 며칠씩 이어질 수 있어,
 * 전체를 한 바퀴씩 섞어 차례로 쓴다 — 한 바퀴 안에서는 모든 테마가 한 번씩 나온다.
 */
export const pickDailyTheme = (ids: readonly number[], now = Date.now()): number | null => {
  if (!ids.length) return null
  const day = Math.floor((now + KST_OFFSET_MS) / DAY_MS)
  // 둘뿐이면 섞지 않고 번갈아 쓴다. 섞으면 바퀴가 바뀔 때 이틀 연속이 나온다
  const round = ids.length > 2 ? Math.floor(day / ids.length) : 0
  const order = shuffled(ids, round)

  // 지난 바퀴의 마지막과 이번 바퀴의 처음이 같으면 하루 미룬다
  if (ids.length > 2 && order[0] === shuffled(ids, round - 1)[ids.length - 1]) {
    order.splice(1, 0, order.shift()!)
  }
  return order[day % ids.length] ?? null
}
