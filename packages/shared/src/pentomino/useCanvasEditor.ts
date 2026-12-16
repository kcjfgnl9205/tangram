import { computed, ref, type Ref } from 'vue'
import { getSymmetricPoints } from '../canvas/geometry'
import { getInitCoordinates, getInitFill, PENTOMINO_SIZE, PIECE_NAMES, type PieceName } from './lib'

/** 한 칸 크기. 조각 좌표가 이 값을 기준으로 돈다 */
export const UNIT = PENTOMINO_SIZE

/** 판 크기 — 칠교놀이와 같은 viewBox 를 기본으로 쓴다 */
export const DEFAULT_WIDTH = 1980
export const DEFAULT_HEIGHT = 1080

export interface CanvasEditorOptions {
  width?: number
  height?: number
}

/**
 * 캔버스 위의 조각 하나 — 칠교놀이 `CommonObject` 와 같은 모양이다.
 * 좌표는 로컬(원점 = 조각 한가운데)에 두고 위치·회전은 따로 들고,
 * 반전은 좌표를 뒤집어 반영한다.
 */
export interface PentominoPiece {
  /**
   * 고유 식별자 (`F-1`, `F-2` …).
   * 칠교와 달리 **같은 조각을 여러 개 쓸 수 있어서** 이름을 id 로 쓸 수 없다.
   */
  id: string
  piece: PieceName
  /** 윤곽 다각형. 좌우/상하 반전이 여기 녹아 있다 */
  coordinates: number[][]
  fill: string
  x: number
  y: number
  rotate: number
}

/** 조각별 사용 개수 — 저장하면 그대로 플레이어가 받는 조각 구성이 된다 */
export type PieceCounts = Partial<Record<PieceName, number>>

/** 새 조각을 놓을 자리 — 6열 2행으로 늘어놓는다 (칠교놀이 initXY 와 같은 발상) */
const SLOT_COLS = 6
const SLOT_ROWS = 2
const slotAt = (index: number, width: number, height: number) => {
  // 자리를 다 쓰면 처음으로 돌아가며 조금씩 밀어 둔다 — 완전히 겹쳐 숨지 않도록
  const lap = Math.floor(index / (SLOT_COLS * SLOT_ROWS))
  const seat = index % (SLOT_COLS * SLOT_ROWS)
  const cw = width / SLOT_COLS
  const ch = height / SLOT_ROWS
  return {
    x: ((seat % SLOT_COLS) + 0.5) * cw + lap * UNIT,
    y: (Math.floor(seat / SLOT_COLS) + 0.5) * ch + lap * UNIT,
  }
}

export function useCanvasEditor(options: CanvasEditorOptions = {}) {
  const width = options.width ?? DEFAULT_WIDTH
  const height = options.height ?? DEFAULT_HEIGHT

  const pieces = ref<PentominoPiece[]>([]) as Ref<PentominoPiece[]>
  // 칠교놀이와 같은 모양으로 들고 있다 — 공용 끌기·회전 컴포저블이 이 배열을 고친다
  const selectedObjects = ref<PentominoPiece[]>([]) as Ref<PentominoPiece[]>
  const selectedPiece = computed(() => selectedObjects.value[0])

  // 지운 조각의 번호를 다시 쓰지 않도록 계속 올라가기만 한다
  let sequence = 0

  /** 조각별로 지금 캔버스에 몇 개 올라가 있나 */
  const counts = computed<PieceCounts>(() => {
    const result: PieceCounts = {}
    for (const name of PIECE_NAMES) {
      const n = pieces.value.filter((p) => p.piece === name).length
      if (n > 0) result[name] = n
    }
    return result
  })

  const countOf = (piece: PieceName) => counts.value[piece] ?? 0

  /** 조각 하나를 더 올린다. 같은 조각을 몇 번이고 올릴 수 있다 */
  function add(piece: PieceName) {
    const spot = slotAt(pieces.value.length, width, height)
    const next: PentominoPiece = {
      id: `${piece}-${++sequence}`,
      piece,
      coordinates: getInitCoordinates(piece, UNIT),
      fill: getInitFill(piece),
      x: spot.x,
      y: spot.y,
      rotate: 0,
    }
    pieces.value.push(next)
    selectedObjects.value = [next]
    return next
  }

  /** 고른 조각을 캔버스에서 뺀다 */
  function removeSelected() {
    const ids = new Set(selectedObjects.value.map((p) => p.id))
    if (!ids.size) return
    pieces.value = pieces.value.filter((p) => !ids.has(p.id))
    selectedObjects.value = []
  }

  /** 그 조각 중 맨 위에 있는 것 하나를 뺀다 — 패널의 빼기 버튼용 */
  function removeLast(piece: PieceName) {
    const index = pieces.value.map((p) => p.piece).lastIndexOf(piece)
    if (index === -1) return
    const [dropped] = pieces.value.splice(index, 1)
    if (dropped) selectedObjects.value = selectedObjects.value.filter((p) => p.id !== dropped.id)
  }

  function clear() {
    pieces.value = []
    selectedObjects.value = []
  }

  const mutate = (fn: (p: PentominoPiece) => void) => selectedObjects.value.forEach(fn)

  const rotateBy = (deg: number) => mutate((p) => (p.rotate = (p.rotate + deg + 360) % 360))

  /**
   * 좌우·상하 반전 — 칠교놀이 `setSymmetryHorizontal` 과 같은 방식이다.
   * 좌표를 원점 기준으로 뒤집고 회전각을 반대로 돌린다. 회전각을 그냥 두면
   * 이미 돌아간 조각이 거울상이 되면서 엉뚱한 방향으로 튄다.
   */
  const flip = (axis: 'horizontal' | 'vertical') =>
    mutate((p) => {
      p.coordinates = p.coordinates.map((coordinate) => getSymmetricPoints(coordinate, axis))
      p.rotate = (360 - p.rotate) % 360
    })

  return {
    width,
    height,
    pieces,
    selectedObjects,
    selectedPiece,
    counts,
    countOf,
    add,
    removeSelected,
    removeLast,
    clear,
    rotateBy,
    flip,
  }
}
