import { computed, ref } from 'vue'
import type { MultiPolygon } from 'polygon-clipping'
import {
  PIECE_NAMES,
  UNIT,
  useCanvasEditor,
  type PentominoDesign,
  type PieceName,
} from '@tangram/shared/pentomino'
import { validateTangram, type ValidationResult } from '@/features/tangram-solver'

/**
 * 꺼낸 조각이 놓이는 자리 — 판 한가운데.
 * 연달아 꺼내도 완전히 포개져 숨지 않도록 중앙에서 조금씩 어긋나게 둔다.
 */
const SPAWN_STEP = UNIT * 0.8
const SPAWN_OFFSETS = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [2, 0],
  [-2, 0],
  [0, 2],
] as const

export interface PentominoGameOptions {
  onSolved?: (result: ValidationResult) => void
}

/**
 * 펜토미노 한 판.
 *
 * 칠교놀이와 다른 점은 하나뿐이다 — 조각이 처음부터 판에 놓여 있지 않고,
 * **도안이 정한 개수만큼** 오른쪽 목록에서 꺼내 쓴다. 같은 조각을 여러 개 받을 수도 있다.
 * 끌기·회전·반전·채점은 모두 칠교와 같은 코드를 쓴다.
 */
export function usePentominoGame(design: PentominoDesign, options: PentominoGameOptions = {}) {
  const editor = useCanvasEditor({ width: design.width, height: design.height })

  /** 도안이 준 조각 구성 — 이게 이 판에서 쓸 수 있는 전부다 */
  const inventory = computed(() =>
    PIECE_NAMES.map((piece) => ({
      piece,
      total: design.pieces[piece] ?? 0,
      used: editor.countOf(piece),
    })).filter((entry) => entry.total > 0),
  )

  const remainingCount = computed(() =>
    inventory.value.reduce((sum, entry) => sum + (entry.total - entry.used), 0),
  )

  const remainingOf = (piece: PieceName) => {
    const entry = inventory.value.find((item) => item.piece === piece)
    return entry ? entry.total - entry.used : 0
  }

  // 정답 실루엣. 저장할 때 이미 절대 좌표라 변환이 필요 없다(answer.x/y/rotate 는 0)
  const target: MultiPolygon = design.answer.coordinatesArr.map((ring) => [
    ring.map(([x, y]) => [x ?? 0, y ?? 0] as [number, number]),
  ])

  const score = ref(0)
  const moves = ref(0)
  const solved = ref(false)
  const startedAt = ref(Date.now())
  /** 정답 미리보기 — 실루엣을 조각 단위로 나눈 경계선을 보여 준다 */
  const isAnswerPreview = ref(false)

  /** 조작이 끝날 때마다 채점한다. 조각을 다 쓰기 전에는 '정답' 으로 보지 않는다 */
  function check() {
    if (!editor.pieces.value.length) {
      score.value = 0
      return
    }
    const result = validateTangram(editor.pieces.value, target)
    score.value = Math.round(result.score * 100)
    if (result.isCorrect && remainingCount.value === 0 && !solved.value) {
      solved.value = true
      options.onSolved?.(result)
    }
  }

  /** 조작 하나가 끝났다 — 횟수를 세고 채점한다 (캔버스의 actionEnd 도 여기로 온다) */
  function noteAction() {
    moves.value += 1
    check()
  }

  /** 조각을 판으로 꺼낸다 — 남은 개수가 없으면 아무 일도 하지 않는다 */
  function take(piece: PieceName) {
    if (remainingOf(piece) <= 0) return
    const placed = editor.add(piece)
    // add() 는 도안 만들기용 자리(6열 2행)에 놓는다. 게임에서는 손이 닿기 쉬운 가운데로 옮긴다
    const seat = editor.pieces.value.length - 1
    const offset = SPAWN_OFFSETS[seat % SPAWN_OFFSETS.length] ?? SPAWN_OFFSETS[0]
    placed.x = design.width / 2 + offset[0] * SPAWN_STEP
    placed.y = design.height / 2 + offset[1] * SPAWN_STEP
    noteAction()
  }

  /** 조각 하나를 목록으로 되돌린다 */
  function putBack(piece: PieceName) {
    if (editor.countOf(piece) === 0) return
    editor.removeLast(piece)
    noteAction()
  }

  function reset() {
    editor.clear()
    score.value = 0
    moves.value = 0
    solved.value = false
    startedAt.value = Date.now()
    isAnswerPreview.value = false
  }

  const elapsedSec = () => Math.round((Date.now() - startedAt.value) / 1000)

  return {
    editor,
    inventory,
    remainingCount,
    remainingOf,
    score,
    moves,
    solved,
    isAnswerPreview,
    startedAt,
    elapsedSec,
    check,
    noteAction,
    take,
    putBack,
    reset,
  }
}
