// 펜토미노의 순수 계산·데이터. vue 에 기대지 않으므로 서버·스크립트에서도 쓸 수 있다.
export { PIECES, PIECE_NAMES, PIECE_SIZE, ORIENTATIONS, orientationsOf } from './pieces'
export { shapeOf, shapeKey, sizeOf, locate } from './pieces'
export type { Cell, PieceName, Rotation } from './pieces'

export { PENTOMINO_SIZE, getInitCoordinates, getInitFill, FALLBACK_FILL } from './shapes'
// 패스 생성은 공용 캔버스가 단일 출처다
export { getPath } from '../../canvas/geometry'

export { localCells, rotateVec } from './geometry'
export type { Vec } from './geometry'

export { solve, findPieceSet, countRegions } from './solver'
export type { Board, Placement, SolveResult } from './solver'

export { buildDesign, countPieces, isValidPieces } from './design'
export type { PentominoAnswer, PentominoDesign, BuildDesignInput } from './design'
