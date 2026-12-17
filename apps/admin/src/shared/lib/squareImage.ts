/**
 * 올린 사진을 **정사각으로 잘라** 퍼즐용 원본과 목록용 썸네일 두 장을 만든다.
 *
 * 슬라이딩 퍼즐은 한 장을 n×n 으로 나눠 쓰므로 가로세로가 다르면 조각이 찌그러진다.
 * 자르는 일을 운영자 손에 맡기지 않고 업로드할 때 가운데 기준으로 처리한다.
 */

/** 퍼즐판에 까는 원본의 한 변. 6×6 이면 한 칸이 200px 이라 충분히 또렷하다 */
const FULL_MAX = 1200

/** 설정창 그림 목록에 까는 축소본 */
const THUMB = 240

/** 이보다 작은 사진은 6×6 에서 한 칸이 100px 아래로 떨어져 무엇인지 알아볼 수 없다 */
export const MIN_SOURCE = 600

const QUALITY = 0.9

export interface SquareImages {
  /** 퍼즐판 원본 */
  full: File
  /** 목록 썸네일 */
  thumb: File
  /** 자르기 전 짧은 변의 길이 — 화면에 알려 주려고 돌려준다 */
  sourceSide: number
}

interface Crop {
  side: number
  sx: number
  sy: number
}

const toBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('이미지를 변환하지 못했습니다'))),
      'image/webp',
      QUALITY,
    )
  })

async function render(bitmap: ImageBitmap, crop: Crop, target: number): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = target
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('이미지를 그릴 수 없습니다')
  // 줄일 때 계단이 생기지 않게 한다
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, crop.sx, crop.sy, crop.side, crop.side, 0, 0, target, target)
  return toBlob(canvas)
}

export async function toSquareImages(file: File): Promise<SquareImages> {
  // EXIF 로 눕혀 찍힌 사진이 그대로 들어오지 않게 한다
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })

  try {
    const side = Math.min(bitmap.width, bitmap.height)
    if (side < MIN_SOURCE) {
      throw new Error(
        `사진이 너무 작습니다 (짧은 변 ${side}px) — ${MIN_SOURCE}px 이상을 올려 주세요`,
      )
    }

    // 가운데를 기준으로 자른다
    const crop: Crop = {
      side,
      sx: (bitmap.width - side) / 2,
      sy: (bitmap.height - side) / 2,
    }

    // 원본보다 키우지는 않는다 — 없는 화질이 생기지 않는다
    const [full, thumb] = await Promise.all([
      render(bitmap, crop, Math.min(side, FULL_MAX)),
      render(bitmap, crop, THUMB),
    ])

    const stem = file.name.replace(/\.[^.]+$/, '') || 'image'
    return {
      full: new File([full], `${stem}.webp`, { type: 'image/webp' }),
      thumb: new File([thumb], `${stem}-thumb.webp`, { type: 'image/webp' }),
      sourceSide: side,
    }
  } finally {
    bitmap.close()
  }
}
