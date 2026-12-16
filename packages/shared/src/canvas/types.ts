export interface Point {
  x: number
  y: number
}

export interface ViewBox {
  x: number
  y: number
  width: number
  height: number
}

/**
 * 캔버스가 그릴 수 있는 최소 조건.
 * 칠교의 `CommonObject` 와 펜토미노 조각이 둘 다 이 모양을 만족한다 —
 * 좌표는 로컬(원점 = 도형 한가운데)에 두고 위치·회전은 따로 들고 있다.
 */
export interface CanvasObject {
  id: string
  x: number
  y: number
  rotate: number
  coordinates: number[][]
}

/** 회전 손잡이 생김새. 게임마다 색과 크기가 달라 밖에서 넘긴다 */
export interface RotateHandleStyle {
  fill?: string
  stroke?: string
  strokeWidth?: number
  strokeOpacity?: number
  /** 손잡이 확대 배율 (기본 1.5) */
  scale?: number
  /** 도형 위로 띄우는 거리 */
  gap?: number
}

/** `ShapeCanvas` 가 밖으로 내주는 것. 제네릭 컴포넌트라 InstanceType 을 못 쓴다 */
export interface ShapeCanvasExposed {
  svg: SVGSVGElement | null
  /** 포인터 위치를 이 캔버스의 좌표계로 옮긴다 */
  toPoint: (event: PointerEvent) => DOMPoint | null
}
