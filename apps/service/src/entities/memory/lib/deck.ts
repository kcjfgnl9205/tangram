import { getResourceUrl } from '@/shared/lib'
import type { Locale, MemoryCategory } from '@/shared/types'
import type { MemoryCardImage } from '../api/memory'

export interface MemoryCardData {
  /** 같은 그림끼리 같은 값 */
  pairId: number
  image: string
  flipped: boolean
  matched: boolean
}

/** n×n 한 판에 필요한 짝 수. n 은 짝수여야 한다 */
export const pairsOf = (size: number) => (size * size) / 2

export const shuffle = <T>(items: readonly T[]): T[] => {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j] as T, arr[i] as T]
  }
  return arr
}

/** 이미지 풀에서 필요한 만큼 무작위로 뽑아 짝지어 섞는다 */
export const buildDeck = (images: readonly string[], size: number): MemoryCardData[] => {
  const picked = shuffle(images).slice(0, pairsOf(size))
  const cards = picked.flatMap((image, pairId) => [
    { pairId, image, flipped: false, matched: false },
    { pairId, image, flipped: false, matched: false },
  ])
  return shuffle(cards)
}

/** R2 상대 경로는 CDN 주소로, 절대 주소는 그대로 */
export const getMemoryImageUrl = (raw: string | null | undefined): string => {
  const v = raw?.trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : getResourceUrl(v)
}

/** 12345ms → "12.3" 초, 1분 넘으면 "1:02.3" */
export const formatElapsed = (ms: number): string => {
  const sec = ms / 1000
  const m = Math.floor(sec / 60)
  const s = (sec % 60).toFixed(1)
  return m > 0 ? `${m}:${s.padStart(4, '0')}` : s
}

export type CategoryChoice = number | 'all'

/** 카테고리 이름은 화면 언어로, 비어 있으면 한국어로 */
export const getCategoryName = (category: MemoryCategory, locale: Locale): string => {
  const names: Record<Locale, string> = {
    ko: category.name_ko,
    en: category.name_en,
    ja: category.name_ja,
  }
  return names[locale]?.trim() || category.name_ko
}

/**
 * 선택한 카테고리에서 뽑을 수 있는 이미지 경로.
 * 'all'(랜덤)은 미분류 + 노출 중인 카테고리의 이미지를 모두 쓴다.
 * 숨긴 카테고리의 이미지는 랜덤에서도 빠진다.
 */
export const poolFor = (
  images: readonly MemoryCardImage[],
  categories: readonly MemoryCategory[],
  choice: CategoryChoice,
): string[] => {
  if (choice !== 'all') return images.filter((i) => i.categoryId === choice).map((i) => i.url)
  const active = new Set(categories.map((c) => c.id))
  return images
    .filter((i) => i.categoryId === null || active.has(i.categoryId))
    .map((i) => i.url)
}
