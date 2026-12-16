// 도형 캔버스 — 칠교놀이(apps/service)와 펜토미노(apps/admin)가 함께 쓴다.
export { default as ShapeCanvas } from './ShapeCanvas.vue'
export { ROTATE_PATH, HORIZONTAL_FLIP_PATH, VERTICAL_FLIP_PATH, TOOL_ICON_SIZE } from './icons'
export { default as ToolIcon } from './ToolIcon.vue'
export { findSnapOffset } from './snap'
export { renderSilhouettePng } from './exportPng'
export type { SilhouettePngOptions } from './exportPng'
export { useShapeDrag } from './useShapeDrag'
export type { ShapeDragOptions } from './useShapeDrag'
export { useShapeRotate } from './useShapeRotate'
export type { ShapeRotateOptions } from './useShapeRotate'
export {
  getPath,
  getPathDistanceAttribute,
  getVertices,
  getSize,
  distPointPoint,
  distPointSegment,
  getCalculateRotation,
  snapAngle,
  snapRightAngle,
  getSymmetricPoints,
  toCanvasPoint,
} from './geometry'
export type { CanvasObject, Point, RotateHandleStyle, ShapeCanvasExposed, ViewBox } from './types'
