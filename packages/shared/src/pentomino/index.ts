// 펜토미노 — 어드민(도안 작성)과 서비스(게임)가 함께 쓴다.
// 조각 좌표·색·풀이는 lib 에, 캔버스 상호작용은 useCanvasEditor + ui 에 있다.
export * from './lib'

export { useCanvasEditor, UNIT, DEFAULT_WIDTH, DEFAULT_HEIGHT } from './useCanvasEditor'
export type { CanvasEditorOptions, PentominoPiece, PieceCounts } from './useCanvasEditor'

export { default as PentominoCanvas } from './ui/PentominoCanvas.vue'
export { default as PiecePreview } from './ui/PiecePreview.vue'
