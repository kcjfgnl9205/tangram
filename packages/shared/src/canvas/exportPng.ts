import type { ViewBox } from './types'

/**
 * 캔버스의 도형 영역을 단색 실루엣 PNG 로 뽑는다 — 목록 썸네일용.
 *
 * 조각을 전부 같은 색으로 칠하면 그 합집합이 곧 실루엣이라 불리언 연산이 필요 없다.
 * 칠교놀이가 쓰던 방식 그대로이고, 펜토미노도 같은 걸 쓴다.
 */
export interface SilhouettePngOptions {
  /** 도형들을 감싼 그룹의 선택자 (`ShapeCanvas` 의 `objectsClass`) */
  areaSelector?: string
  fillColor?: string
  /** 그릴 범위. 넘기지 않으면 캔버스 전체를 그린다 */
  viewBox?: ViewBox
}

export async function renderSilhouettePng(
  svg: SVGSVGElement | null | undefined,
  options: SilhouettePngOptions = {},
): Promise<Blob> {
  const { areaSelector = 'g.problem-area', fillColor = '#333333' } = options
  if (!svg) throw new Error('SVG element not found')

  const area = svg.querySelector(areaSelector)
  if (!area) throw new Error(`Area not found: ${areaSelector}`)

  const { x, y, width, height } = options.viewBox ?? svg.viewBox.baseVal
  if (!width || !height) throw new Error('SVG viewBox is missing')

  // 클론 후 모든 path 의 fill/stroke 를 단색으로 통일
  const cloned = area.cloneNode(true) as SVGElement
  // 선택 시 뜨는 회전 손잡이(.rotate)·툴바 같은 UI 는 썸네일에 들어가면 안 된다
  cloned.querySelectorAll('.rotate, .toolbar').forEach((el) => el.remove())
  cloned.querySelectorAll('path').forEach((el) => {
    el.setAttribute('fill', fillColor)
    el.setAttribute('stroke', fillColor)
    el.removeAttribute('style')
    el.removeAttribute('stroke-width')
  })

  const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}">${cloned.outerHTML}</svg>`
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }))

  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error('2d context를 만들지 못했습니다'))
        return
      }
      ctx.drawImage(img, 0, 0)
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(url)
        if (blob) resolve(blob)
        else reject(new Error('PNG 변환에 실패했습니다'))
      }, 'image/png')
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('실루엣 SVG 를 그리지 못했습니다'))
    }
    img.src = url
  })
}
