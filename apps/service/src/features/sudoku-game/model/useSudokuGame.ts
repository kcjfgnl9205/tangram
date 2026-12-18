import { computed, onScopeDispose, ref } from 'vue'
import {
  beginSudokuSession,
  finishSudokuSession,
  isFilled,
  parseGrid,
  remainingCounts,
  requestSudokuHint,
  serializeGrid,
  startSudokuSession,
  submitSudokuScore,
  type SudokuFinishResult,
  type SudokuGeometry,
  type SudokuMode,
} from '@/entities/sudoku'

interface Options extends SudokuGeometry {
  levelId: number
  mode: SudokuMode
  /** 연습에서 같은 문제를 다시 받을 때 */
  puzzleId?: number | null
}

export type SudokuStatus = 'loading' | 'playing' | 'done' | 'failed'

/** 화면 시계가 깜빡이지 않을 만큼만 자주 돈다 */
const TICK_MS = 100

export function useSudokuGame(options: Options) {
  const geometry: SudokuGeometry = {
    size: options.size,
    boxRows: options.boxRows,
    boxCols: options.boxCols,
  }
  const total = geometry.size * geometry.size

  const values = ref<number[]>(Array.from({ length: total }, () => 0))
  const given = ref<boolean[]>(Array.from({ length: total }, () => false))
  const notes = ref<number[][]>(Array.from({ length: total }, () => []))
  const selected = ref<number | null>(null)
  const noteMode = ref(false)

  const status = ref<SudokuStatus>('loading')
  const checking = ref(false)
  const elapsedMs = ref(0)
  const hinted = ref(new Set<number>())
  /** 다 채웠는데 틀렸다 — 어느 칸인지는 말하지 않는다 */
  const notYet = ref(false)
  const result = ref<SudokuFinishResult | null>(null)
  const registeredRank = ref<number | null>(null)

  /** 첫 입력이 있었는지 — 그때부터 시계가 돈다 */
  let began = false

  const sessionId = ref('')
  const puzzleId = ref(0)
  const puzzleDate = ref<string | null>(null)

  /** 아직 몇 칸 남았는지 — 팔레트에서 다 쓴 기호를 흐리게 한다 */
  const remaining = computed(() => remainingCounts(values.value, geometry.size))
  const usedHint = computed(() => hinted.value.size > 0)

  let timer: ReturnType<typeof setInterval> | null = null
  const stopTimer = () => {
    if (timer) clearInterval(timer)
    timer = null
  }
  onScopeDispose(stopTimer)

  function startTimer() {
    stopTimer()
    const from = Date.now()
    timer = setInterval(() => {
      elapsedMs.value = Date.now() - from
    }, TICK_MS)
  }

  /** 판만 먼저 보여 주고, 처음 만지는 순간 서버·화면 시계를 함께 켠다 */
  function begin() {
    if (began || status.value !== 'playing') return
    began = true
    startTimer()
    beginSudokuSession(sessionId.value).catch((e) => console.error(e))
  }

  async function start() {
    status.value = 'loading'
    began = false
    stopTimer()
    elapsedMs.value = 0
    try {
      const session = await startSudokuSession(
        options.levelId,
        options.mode,
        options.puzzleId ?? null,
      )
      const parsed = parseGrid(session.givens)

      values.value = [...parsed]
      given.value = parsed.map((v) => v !== 0)
      notes.value = Array.from({ length: total }, () => [])
      selected.value = null
      hinted.value = new Set()
      notYet.value = false
      result.value = null
      registeredRank.value = null

      sessionId.value = session.sessionId
      puzzleId.value = session.puzzleId
      puzzleDate.value = session.puzzleDate

      status.value = 'playing'
    } catch (e) {
      console.error(e)
      status.value = 'failed'
    }
  }

  const editable = (index: number) =>
    status.value === 'playing' && !given.value[index] && index >= 0 && index < total

  function select(index: number) {
    if (status.value !== 'playing') return
    begin()
    selected.value = index
  }

  function writeNote(index: number, value: number) {
    const current = notes.value[index] ?? []
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value].sort((a, b) => a - b)
    notes.value = notes.value.map((n, i) => (i === index ? next : n))
  }

  function writeValue(index: number, value: number) {
    values.value = values.value.map((v, i) => (i === index ? value : v))
    notes.value = notes.value.map((n, i) => (i === index ? [] : n))
    // 판을 건드리면 '아직 아니에요' 를 거둔다 — 고친 뒤에도 남아 있으면 헷갈린다
    notYet.value = false
  }

  /** 팔레트나 키보드로 기호 하나를 놓는다 */
  function input(value: number) {
    const index = selected.value
    if (index === null || !editable(index)) return
    begin()

    if (noteMode.value) {
      writeNote(index, value)
      return
    }

    // 같은 값을 다시 누르면 지운다 — 아이가 지우개를 찾지 않아도 된다
    writeValue(index, values.value[index] === value ? 0 : value)
    void checkIfFilled()
  }

  function erase() {
    const index = selected.value
    if (index === null || !editable(index)) return
    writeValue(index, 0)
  }

  /** 막힌 칸의 정답을 받는다 — 한 번이라도 쓰면 랭킹에서 빠진다 */
  async function hint() {
    const index = selected.value
    if (index === null || !editable(index) || !sessionId.value) return
    begin()

    try {
      const value = await requestSudokuHint(sessionId.value, index)
      writeValue(index, value)
      hinted.value = new Set(hinted.value).add(index)
      await checkIfFilled()
    } catch (e) {
      console.error(e)
    }
  }

  /**
   * 다 채우는 순간 서버에 채점을 맡긴다 — '제출' 단추가 없는 이유다.
   *
   * **틀려도 어느 칸인지 말하지 않는다.** 짚어 주면 기호를 하나씩 눌러 보며
   * 색이 바뀌는지로 답을 캐낼 수 있다 — 그러면 푸는 게 아니라 찍는 게 된다.
   */
  async function checkIfFilled() {
    if (!isFilled(values.value) || checking.value || status.value !== 'playing') return

    checking.value = true
    try {
      const outcome = await finishSudokuSession(sessionId.value, serializeGrid(values.value))

      if (!outcome.correct) {
        notYet.value = true
        return
      }

      result.value = outcome
      elapsedMs.value = outcome.elapsedMs
      status.value = 'done'
      stopTimer()
    } catch (e) {
      console.error(e)
    } finally {
      checking.value = false
    }
  }

  /** 결과창에서 닉네임을 받아 등록한다 */
  async function submit(nickname: string): Promise<number> {
    const rank = await submitSudokuScore(sessionId.value, nickname)
    registeredRank.value = rank
    return rank
  }

  return {
    // 상태
    values,
    given,
    notes,
    selected,
    noteMode,
    status,
    checking,
    elapsedMs,
    hinted,
    notYet,
    result,
    registeredRank,
    puzzleId,
    puzzleDate,
    // 파생
    remaining,
    usedHint,
    geometry,
    // 동작
    start,
    select,
    input,
    erase,
    hint,
    submit,
  }
}
