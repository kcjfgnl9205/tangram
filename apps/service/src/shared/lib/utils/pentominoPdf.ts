import {
  FALLBACK_FILL,
  getInitCoordinates,
  getPath,
  PIECE_NAMES,
  type PentominoDesign,
  type PieceName,
} from '@tangram/shared/pentomino'
import type jsPDF from 'jspdf'
import {
  addImageContain,
  buildWorksheetEl,
  captureWorksheetPng,
  PAGE_USABLE_W_MM,
  PIECES_VIEWBOX,
  readThemeColors,
  svgStringToPngDataUrl,
  type SilhouetteSvg,
  type ThemeColors,
} from './export'
import { getResourceUrl } from './storage'

/**
 * jspdf 는 pako·fflate 까지 끌고 와서 650kB 가 넘는다. 정적으로 import 하면
 * shared/lib 배럴을 거쳐 라우터까지 딸려 들어가 첫 화면에 실린다 — PDF 를
 * 한 번도 안 받는 사람까지 내려받게 된다. 쓰는 자리에서 불러온다.
 * (같은 이유로 html2canvas 도 아래에서 동적으로 부른다.)
 */
const loadJsPdf = async () => (await import('jspdf')).default

/**
 * 펜토미노 도안 인쇄 — 문제 1쪽 + 잘라 쓰는 조각 쪽.
 *
 * 칠교놀이와 달리 **조각 쪽이 도안마다 다르다.** 칠교는 늘 같은 7조각이지만
 * 펜토미노는 같은 조각을 여러 개 쓸 수 있어서(F×2 면 F 가 두 장 필요하다),
 * 12조각을 다 깔아 두면 오려서 풀 수가 없다. 그래서 도안이 쓴 조각만, 쓴
 * 개수만큼 깐다.
 *
 * 조각 쪽은 문제 쪽과 **같은 축척**이다 — 둘 다 viewBox 990 을 A4 가로
 * 사용폭(190mm)에 맞추므로, 오려 낸 조각이 인쇄된 실루엣에 그대로 들어맞는다.
 */

/**
 * 조각 쪽의 칸 나누기 — 가장 긴 조각(I, 다섯 칸)이 들어갈 크기로 칸을 잡고
 * 한 장에 몇 개가 들어가는지 역산한다. unit 이 커지면 칸도 커지고 장수가 는다.
 */
const planGrid = (unit: number) => {
  const cell = unit * 5.4 // 다섯 칸 + 가위질 여백
  const cols = Math.max(1, Math.floor(PIECES_VIEWBOX / cell))
  const rows = Math.max(1, Math.floor(PIECES_VIEWBOX / cell))
  return {
    cols,
    rows,
    perPage: cols * rows,
    cellW: PIECES_VIEWBOX / cols,
    cellH: PIECES_VIEWBOX / rows,
  }
}

/**
 * 테마가 정한 조각 색을 실제 색값으로 읽는다.
 * SVG 를 문서 밖에서 래스터화하므로 `var(--theme-pentomino-*)` 는 풀리지 않는다.
 */
const readPieceColors = (): Record<PieceName, string> => {
  const cs = getComputedStyle(document.documentElement)
  const entries = PIECE_NAMES.map((name) => {
    const value = cs.getPropertyValue(`--theme-pentomino-${name.toLowerCase()}`).trim()
    return [name, value || FALLBACK_FILL[name]] as const
  })
  return Object.fromEntries(entries) as Record<PieceName, string>
}

/** 도안의 정답 좌표에서 실루엣을 만든다 — 캔버스가 떠 있지 않아도 된다 */
const buildSilhouette = (design: PentominoDesign, theme: ThemeColors): SilhouetteSvg => {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let body = ''

  for (const coordinates of design.answer.coordinatesArr) {
    body +=
      `<path d="${getPath(coordinates)}" fill="${theme.outline}" stroke="${theme.outline}" ` +
      `stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`

    for (const point of coordinates) {
      const x = point[0] ?? 0
      const y = point[1] ?? 0
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }

  if (!Number.isFinite(minX)) throw new Error('정답 좌표가 비어 있습니다')

  // stroke-width 6 의 절반만큼 테두리가 밖으로 나간다
  const pad = 3
  return {
    inner: body,
    box: {
      x: minX - pad,
      y: minY - pad,
      width: maxX - minX + pad * 2,
      height: maxY - minY + pad * 2,
    },
  }
}

/** 조각 구성을 낱장 목록으로 편다 — `{F:2, L:1}` → `[F, F, L]` */
const flattenPieces = (pieces: PentominoDesign['pieces']): PieceName[] =>
  PIECE_NAMES.flatMap((name) => Array.from({ length: pieces[name] ?? 0 }, () => name))

/** 조각 쪽 한 장. 낱장들을 3×3 칸에 하나씩 놓는다 */
const buildPiecesPageSvg = (
  names: PieceName[],
  unit: number,
  colors: Record<PieceName, string>,
  theme: ThemeColors,
): string => {
  const { cols, cellW, cellH } = planGrid(unit)

  const body = names
    .map((name, index) => {
      const cx = (((index % cols) + 0.5) * cellW).toFixed(2)
      const cy = ((Math.floor(index / cols) + 0.5) * cellH).toFixed(2)
      const d = getPath(getInitCoordinates(name, unit))
      return (
        `<g transform="translate(${cx}, ${cy})">` +
        `<path d="${d}" fill="${colors[name]}" stroke="${theme.outline}" ` +
        `stroke-width="2" stroke-linejoin="round"/>` +
        `</g>`
      )
    })
    .join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PIECES_VIEWBOX}" height="${PIECES_VIEWBOX}" ` +
    `viewBox="0 0 ${PIECES_VIEWBOX} ${PIECES_VIEWBOX}">${body}</svg>`
  )
}

/** 조각 쪽들을 PDF 뒤에 붙인다 — 한 장에 9개씩 */
const appendPiecesPages = async (
  pdf: jsPDF,
  design: PentominoDesign,
  theme: ThemeColors,
  colors: Record<PieceName, string>,
) => {
  const names = flattenPieces(design.pieces)
  const { perPage } = planGrid(design.unit)
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()

  for (let from = 0; from < names.length; from += perPage) {
    const svg = buildPiecesPageSvg(names.slice(from, from + perPage), design.unit, colors, theme)
    const png = await svgStringToPngDataUrl(svg, PIECES_VIEWBOX, PIECES_VIEWBOX)
    pdf.addPage()
    addImageContain(pdf, png, 1, pageW, pageH, 10)
  }
}

/** 문제 1쪽을 PDF 에 그린다 */
const addWorksheetPage = async (
  pdf: jsPDF,
  design: PentominoDesign,
  title: string,
  theme: ThemeColors,
) => {
  const { container, mount } = buildWorksheetEl(buildSilhouette(design, theme), title, theme)
  try {
    const capture = await captureWorksheetPng(mount, 2)
    const width = PAGE_USABLE_W_MM
    pdf.addImage(
      capture.dataUrl,
      'PNG',
      10,
      10,
      width,
      (capture.heightPx / capture.widthPx) * width,
    )
  } finally {
    container.remove()
  }
}

/** 도안 한 장 — 문제 1쪽 + 그 도안이 쓰는 조각 쪽 */
export const downloadPentominoPdf = async (
  design: PentominoDesign,
  title: string,
): Promise<void> => {
  const theme = readThemeColors()
  const JsPDF = await loadJsPdf()
  const pdf = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  await addWorksheetPage(pdf, design, title, theme)
  await appendPiecesPages(pdf, design, theme, readPieceColors())

  pdf.save(`${title}.pdf`)
}

/** 묶음 인쇄에 넘길 도안 한 건 */
export interface PentominoPrintEntry {
  title: string
  /** pentominos.json_url — 조각 구성과 정답 좌표가 들어 있다 */
  jsonUrl: string
}

export interface PentominoBulkOptions {
  /** 진행 상황 — 모달 없이 토스트로 알려주기 위해 */
  onProgress?: (done: number, total: number) => void
}

/**
 * 고른 도안 여러 장을 PDF 한 파일로 묶는다.
 *
 * 칠교놀이(`downloadTangramsPdf`)는 조각 쪽을 맨 뒤에 한 번만 붙이지만, 여기선
 * **도안마다 조각 구성이 달라** 문제 쪽 바로 뒤에 그 도안의 조각 쪽을 붙인다.
 * 그래야 오려 놓고 어느 도안 것인지 헷갈리지 않는다.
 */
export const downloadPentominosPdf = async (
  entries: PentominoPrintEntry[],
  filename = '펜토미노 모음.pdf',
  options: PentominoBulkOptions = {},
): Promise<{ printed: number; failed: string[] }> => {
  if (entries.length === 0) throw new Error('인쇄할 도안이 없습니다')

  const theme = readThemeColors()
  const colors = readPieceColors()
  const JsPDF = await loadJsPdf()
  const pdf = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const failed: string[] = []
  let printed = 0

  for (const entry of entries) {
    try {
      const res = await fetch(getResourceUrl(entry.jsonUrl))
      if (!res.ok) throw new Error(`${res.status}`)
      const design = (await res.json()) as PentominoDesign
      if (!design?.answer?.coordinatesArr) throw new Error('정답 좌표 없음')

      if (printed > 0) pdf.addPage()
      await addWorksheetPage(pdf, design, entry.title, theme)
      await appendPiecesPages(pdf, design, theme, colors)
      printed++
    } catch (e) {
      // 한 건이 실패해도 나머지는 뽑는다 — 수업 직전에 전부 날아가면 곤란하다
      console.warn(`묶음 인쇄 실패: ${entry.title}`, e)
      failed.push(entry.title)
    }
    options.onProgress?.(printed + failed.length, entries.length)
  }

  if (printed === 0) throw new Error('인쇄할 수 있는 도안이 없습니다')

  pdf.save(filename)
  return { printed, failed }
}
