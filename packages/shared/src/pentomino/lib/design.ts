import { getVertices } from '../../canvas/geometry'
import type { PentominoPiece, PieceCounts } from '../useCanvasEditor'
import { PIECE_NAMES, type PieceName } from './pieces'

/**
 * 저장되는 도안 한 벌 — 칠교놀이가 올리는 JSON 과 같은 모양이다.
 *
 * 정답은 **조각들의 합집합**이다. 같은 색으로 전부 칠하면 그게 실루엣이라
 * 불리언 연산이 필요 없다(칠교놀이 `SaveModal` 과 같은 방식).
 */
export interface PentominoAnswer {
  type: 'answer'
  x: 0
  y: 0
  rotate: 0
  /** 조각마다 하나씩 — 회전·이동이 반영된 절대 좌표 */
  coordinatesArr: number[][][]
  /** 위를 펼쳐 중복 꼭짓점을 걷어낸 것 (칠교 `AnswerObject` 와 같은 용도) */
  coordinates: number[][]
}

export interface PentominoDesign {
  /** 조각 구성 — 플레이어가 받는 조각과 개수가 된다 */
  pieces: PieceCounts
  answer: PentominoAnswer
  /** 한 칸 크기. 좌표를 읽을 때 기준이 된다 */
  unit: number
  /** 만들 당시 판 크기 */
  width: number
  height: number
}

/** 중복 꼭짓점 제거 — 칠교 `AnswerObject.initCoordinates` 와 같은 규칙(소수점 5자리) */
const dedupeCoords = (arr: number[][][]) => {
  const seen = new Set<string>()
  const result: number[][] = []
  for (const [x, y] of arr.flat()) {
    const px = x as number
    const py = y as number
    const key = `${px.toFixed(5)},${py.toFixed(5)}`
    if (seen.has(key)) continue
    seen.add(key)
    result.push([px, py])
  }
  return result
}

/** 캔버스에 올라간 조각들을 세어 구성을 만든다 */
export function countPieces(pieces: readonly PentominoPiece[]): PieceCounts {
  const counts: PieceCounts = {}
  for (const name of PIECE_NAMES) {
    const n = pieces.filter((p) => p.piece === name).length
    if (n > 0) counts[name] = n
  }
  return counts
}

export interface BuildDesignInput {
  pieces: readonly PentominoPiece[]
  unit: number
  width: number
  height: number
}

/** 지금 캔버스 상태를 저장할 도안으로 바꾼다 */
export function buildDesign({ pieces, unit, width, height }: BuildDesignInput): PentominoDesign {
  const coordinatesArr = pieces.map((piece) => getVertices(piece) as number[][])
  return {
    pieces: countPieces(pieces),
    answer: {
      type: 'answer',
      x: 0,
      y: 0,
      rotate: 0,
      coordinatesArr,
      coordinates: dedupeCoords(coordinatesArr),
    },
    unit,
    width,
    height,
  }
}

/** 조각 구성이 성립하나 — DB 의 `pentominos_pieces_shape_check` 와 같은 조건 */
export function isValidPieces(counts: PieceCounts): boolean {
  const entries = Object.entries(counts) as [PieceName, number][]
  if (!entries.length) return false
  return entries.every(
    ([name, n]) => PIECE_NAMES.includes(name) && Number.isInteger(n) && n >= 1,
  )
}
