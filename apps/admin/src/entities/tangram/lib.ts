import { getVertices, type CanvasObject } from '@tangram/shared/canvas'

/**
 * 칠교 도안의 모양과 저장 형식.
 *
 * 만드는 판은 펜토미노와 같은 크기로 넓게 쓴다. 다만 서비스는 이 판의 왼쪽 절반에만 정답을
 * 그리므로, 저장할 때 모양을 `ANSWER_AREA` 가운데로 옮긴다.
 */
export const BOARD = { width: 1980, height: 1080 } as const
/** 풀이 화면에서 정답이 놓이는 왼쪽 절반 */
const ANSWER_AREA = { width: 990, height: 1080 } as const
/** 일곱 조각을 모은 정사각형의 한 변. 서비스의 자유 놀이판과 같은 크기 */
const SIZE = 400
/** 풀이 화면에서 조각이 놓이는 자리의 가운데 */
const PUZZLE_CENTER = { x: 1490, y: 540 } as const

export interface TangramPiece extends CanvasObject {
  /** 서비스가 테마 색을 고르는 이름이기도 하다 (`--theme-tangram01`) */
  tangramType: string
  label: string
  fill: string
}

const MAX = SIZE / 2
const MID = SIZE / 4
const MIN = SIZE / 8
const WS = MID + MIN

/** 조각 이름·색과, 정사각형 가운데를 원점으로 둔 자리·윤곽 */
// prettier-ignore
const PIECES = [
  { label: '큰 삼각형 1', fill: '#1E2A38', x: 0, y: -MID, coordinates: [[-MAX, -MID], [MAX, -MID], [0, MID]] },
  { label: '큰 삼각형 2', fill: '#C97D8C', x: MID, y: 0, coordinates: [[MID, MAX], [MID, -MAX], [-MID, 0]] },
  { label: '작은 삼각형 1', fill: '#7A8B58', x: -WS, y: -MID, coordinates: [[-MIN, -MID], [-MIN, MID], [MIN, 0]] },
  { label: '정사각형', fill: '#E3C9A8', x: -MID, y: 0, coordinates: [[0, -MID], [-MID, 0], [0, MID], [MID, 0]] },
  { label: '작은 삼각형 2', fill: '#E76F51', x: 0, y: MIN, coordinates: [[-MID, MIN], [0, -MIN], [MID, MIN]] },
  { label: '중간 삼각형', fill: '#E9C46A', x: -MID, y: MID, coordinates: [[-MID, -MID], [-MID, MID], [MID, MID]] },
  { label: '평행사변형', fill: '#80CFA9', x: MIN, y: WS, coordinates: [[-WS, -MIN], [MIN, -MIN], [WS, MIN], [-MIN, MIN]] },
]

/** 일곱 조각을 정사각형으로 모아 놓은 처음 상태 */
export function createPieces(center = { x: BOARD.width / 2, y: BOARD.height / 2 }): TangramPiece[] {
  return PIECES.map((piece, index) => {
    const tangramType = `tangram0${index + 1}`
    return {
      ...piece,
      id: tangramType,
      tangramType,
      x: center.x + piece.x,
      y: center.y + piece.y,
      rotate: 0,
    }
  })
}

type Ring = [number, number][]

/** 부호 있는 넓이 — 뒤집은 조각은 꼭짓점 방향이 반대라 음수가 나온다 */
const signedArea = (ring: Ring) =>
  ring.reduce((sum, [x1, y1], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length]!
    return sum + (x1 * y2 - x2 * y1) / 2
  }, 0)

/** 볼록 다각형 둘이 겹친 넓이 — 칠교 조각은 모두 볼록해서 변마다 잘라 내면 된다 */
function intersectionArea(a: Ring, b: Ring) {
  const clip = signedArea(b) < 0 ? [...b].reverse() : b
  let output = a
  for (let i = 0; i < clip.length && output.length; i++) {
    const [x1, y1] = clip[i]!
    const [x2, y2] = clip[(i + 1) % clip.length]!
    const side = ([x, y]: [number, number]) => (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)
    output = output.flatMap((point, j) => {
      const previous = output[(j + output.length - 1) % output.length]!
      const [d1, d2] = [side(previous), side(point)]
      const t = d1 / (d1 - d2)
      const cross: [number, number] = [
        previous[0] + t * (point[0] - previous[0]),
        previous[1] + t * (point[1] - previous[1]),
      ]
      if (d2 >= 0) return d1 >= 0 ? [point] : [cross, point]
      return d1 >= 0 ? [cross] : []
    })
  }
  return Math.abs(signedArea(output))
}

/** 모양 전체를 감싸는 네모의 가운데와 폭 */
function getBounds(pieces: readonly TangramPiece[]) {
  const points = pieces.flatMap((piece) => getVertices(piece))
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  const [left, right] = [Math.min(...xs), Math.max(...xs)]
  return {
    x: (left + right) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
    width: right - left,
  }
}

/** 저장되는 정답 영역이 지금 판에서 차지하는 범위 — 썸네일도 이만큼만 잘라 그린다 */
export function getAnswerViewBox(pieces: readonly TangramPiece[]) {
  const { x, y } = getBounds(pieces)
  return { x: x - ANSWER_AREA.width / 2, y: y - ANSWER_AREA.height / 2, ...ANSWER_AREA }
}

/** 서비스 채점이 허용하는 겹침(1%) — 이보다 겹친 도안은 아무도 풀 수 없다 */
const OVERLAP_LIMIT = SIZE * SIZE * 0.01

/** 저장해도 풀 수 있는 도안인지 본다. 문제가 있으면 이유를 돌려준다 */
export function findDesignProblem(pieces: readonly TangramPiece[]): string | null {
  const rings = pieces.map((piece) => getVertices(piece))
  const isOutside = rings
    .flat()
    .some(([x, y]) => x < -1 || y < -1 || x > BOARD.width + 1 || y > BOARD.height + 1)
  if (isOutside) return '판 밖으로 나간 조각이 있습니다'
  if (getBounds(pieces).width > ANSWER_AREA.width) {
    return '모양이 너무 넓습니다. 판 너비의 절반 안에 들어와야 합니다'
  }

  let overlap = 0
  rings.forEach((ring, i) =>
    rings.slice(i + 1).forEach((other) => (overlap += intersectionArea(ring, other))),
  )
  return overlap >= OVERLAP_LIMIT ? '서로 겹친 조각이 있습니다' : null
}

/** 저장되는 JSON — 서비스의 `createObject` 가 읽는 형식이다: 정답 하나 + 조각 일곱 */
export function buildDesign(pieces: readonly TangramPiece[]) {
  const area = getAnswerViewBox(pieces)
  const coordinatesArr = pieces.map((piece) =>
    getVertices(piece).map(([x, y]) => [x - area.x, y - area.y]),
  )
  return [
    { type: 'answer', x: 0, y: 0, rotate: 0, coordinatesArr },
    ...createPieces(PUZZLE_CENTER).map(({ tangramType, x, y, rotate, coordinates, fill }) => ({
      type: 'tangram',
      tangramType,
      x,
      y,
      rotate,
      coordinates,
      fill,
    })),
  ]
}
