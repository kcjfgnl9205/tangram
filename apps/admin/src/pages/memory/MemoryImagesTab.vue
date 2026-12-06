<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  createCardImage,
  deleteCardImage,
  fetchBackImage,
  fetchCardImages,
  fetchCategories,
  setCardImageCategory,
  toggleCardImage,
  updateBackImage,
} from '@/entities/memory/api/memory.api'
import { memoryImageSrc } from '@/entities/memory/lib'
import { uploadToR2, validateImageFile } from '@/shared/lib/r2'
import type { MemoryCardImage, MemoryCategory } from '@/shared/types/types'

const images = ref<MemoryCardImage[]>([])
const categories = ref<MemoryCategory[]>([])
// 업로드할 때 붙일 카테고리 ('' = 미분류)
const uploadCategory = ref<number | ''>('')
// 목록 필터: 'all' | 'none'(미분류) | 카테고리 id
const filter = ref<'all' | 'none' | number>('all')
const backUrl = ref<string | null>(null)
const isLoading = ref(false)
const uploading = ref(false)
const error = ref<string | null>(null)

const cardInput = ref<HTMLInputElement | null>(null)
const backInput = ref<HTMLInputElement | null>(null)

const activeCount = computed(() => images.value.filter((i) => i.is_active).length)

const visibleImages = computed(() =>
  images.value.filter((i) => {
    if (filter.value === 'all') return true
    if (filter.value === 'none') return i.category_id === null
    return i.category_id === filter.value
  }),
)

async function load() {
  isLoading.value = true
  const [list, back, cats] = await Promise.all([
    fetchCardImages(),
    fetchBackImage(),
    fetchCategories(),
  ])
  error.value = list.error ?? back.error ?? cats.error ?? null
  images.value = list.images
  categories.value = cats.categories
  backUrl.value = back.url
  isLoading.value = false
}
onMounted(load)

/** 선택한 파일을 R2 에 올린 뒤 handler 로 넘긴다. 실패한 파일은 모아서 알린다 */
async function uploadFiles(files: File[], handler: (fileName: string) => Promise<string | undefined>) {
  error.value = null
  uploading.value = true
  const failures: string[] = []
  for (const file of files) {
    const invalid = validateImageFile(file)
    if (invalid) {
      failures.push(`${file.name}: ${invalid}`)
      continue
    }
    try {
      const { fileName } = await uploadToR2(file, 'memory')
      const err = await handler(fileName)
      if (err) failures.push(`${file.name}: ${err}`)
    } catch (e) {
      failures.push(`${file.name}: ${e instanceof Error ? e.message : '업로드 실패'}`)
    }
  }
  uploading.value = false
  if (failures.length) error.value = failures.join('\n')
}

async function handleCardFiles(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  if (!files.length) return
  await uploadFiles(files, async (fileName) => (await createCardImage(fileName, uploadCategory.value === '' ? null : uploadCategory.value)).error,
  )
  await load()
}

async function handleBackFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  await uploadFiles([file], async (fileName) => (await updateBackImage(fileName)).error)
  await load()
}

async function resetBack() {
  if (!confirm('뒷면 이미지를 지우고 기본 디자인으로 되돌릴까요?')) return
  const result = await updateBackImage(null)
  if (result.error) error.value = result.error
  else backUrl.value = null
}

async function changeCategory(image: MemoryCardImage, event: Event) {
  const value = (event.target as HTMLSelectElement).value
  const next = value === '' ? null : Number(value)
  const result = await setCardImageCategory(image.id, next)
  if (result.error) {
    error.value = result.error
    return
  }
  image.category_id = next
}

async function toggle(image: MemoryCardImage) {
  const next = !image.is_active
  const result = await toggleCardImage(image.id, next)
  if (result.error) {
    error.value = result.error
    return
  }
  image.is_active = next
}

async function remove(image: MemoryCardImage) {
  if (!confirm('이 카드 이미지를 삭제하시겠습니까?')) return
  const result = await deleteCardImage(image.id)
  if (result.error) {
    error.value = result.error
    return
  }
  await load()
}
</script>

<template>
  <div class="space-y-8">
    <div
      v-if="error"
      class="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm whitespace-pre-line"
      role="alert"
    >
      {{ error }}
    </div>

    <!-- 뒷면 -->
    <section>
      <h2 class="text-heading-md text-gray-900">기본 카드 뒷면</h2>
      <p class="mt-1 text-xs text-gray-500">
        뒷면을 따로 정하지 않은 카테고리와 '랜덤'에서 쓰는 뒷면입니다. 카테고리별 뒷면은 '카테고리' 탭에서 설정합니다. 비우면 기본 디자인이 표시됩니다.
      </p>
      <div class="mt-3 flex items-center gap-4">
        <span
          class="grid place-items-center w-20 h-20 border border-gray-200 rounded-lg bg-gray-50 overflow-hidden"
        >
          <img
            v-if="backUrl"
            :src="memoryImageSrc(backUrl)"
            alt="카드 뒷면 미리보기"
            class="w-full h-full object-cover"
          />
          <span v-else class="text-xs text-gray-400">기본</span>
        </span>
        <div class="flex gap-2">
          <button
            type="button"
            class="px-3 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            :disabled="uploading"
            @click="backInput?.click()"
          >
            {{ backUrl ? '이미지 변경' : '이미지 선택' }}
          </button>
          <button
            v-if="backUrl"
            type="button"
            class="px-3 py-2 text-sm font-medium text-gray-500 rounded-lg hover:bg-gray-50"
            :disabled="uploading"
            @click="resetBack"
          >
            기본으로
          </button>
        </div>
        <input
          ref="backInput"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          class="sr-only"
          aria-label="뒷면 이미지 파일 선택"
          @change="handleBackFile"
        />
      </div>
    </section>

    <!-- 앞면 -->
    <section>
      <div class="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 class="text-heading-md text-gray-900">카드 앞면 이미지</h2>
          <p class="mt-1 text-xs text-gray-500">
            노출 중 {{ activeCount }}장. 게임 시작 시 이 중에서 필요한 만큼 무작위로 뽑습니다.
            PNG · JPG · WEBP · SVG, 파일당 최대 2MB, 여러 장 한 번에 선택할 수 있습니다.
          </p>
        </div>
        <div class="flex items-end gap-2">
          <div>
            <label for="memory-upload-cat" class="block text-xs font-medium text-gray-700 mb-1">
              올릴 카테고리
            </label>
            <select id="memory-upload-cat" v-model="uploadCategory" class="input-base">
              <option value="">미분류</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name_ko }}</option>
            </select>
          </div>
          <button
            type="button"
            class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            :disabled="uploading"
            @click="cardInput?.click()"
          >
            {{ uploading ? '업로드 중…' : '+ 이미지 추가' }}
          </button>
        </div>
        <input
          ref="cardInput"
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          class="sr-only"
          aria-label="카드 앞면 이미지 파일 선택"
          @change="handleCardFiles"
        />
      </div>

      <div class="mt-4">
        <label for="memory-filter" class="text-xs font-medium text-gray-700 mr-2">보기</label>
        <select id="memory-filter" v-model="filter" class="input-base !w-auto">
          <option value="all">전체</option>
          <option value="none">미분류</option>
          <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name_ko }}</option>
        </select>
      </div>

      <p v-if="isLoading" class="py-16 text-center text-gray-500">불러오는 중…</p>
      <p v-else-if="visibleImages.length === 0" class="py-16 text-center text-gray-500">
        등록된 카드 이미지가 없습니다.
      </p>
      <ul v-else class="mt-4 grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3 list-none p-0">
        <li
          v-for="image in visibleImages"
          :key="image.id"
          class="border border-gray-200 rounded-lg overflow-hidden"
          :class="image.is_active ? '' : 'opacity-50'"
        >
          <img
            :src="memoryImageSrc(image.image_url)"
            :alt="`카드 이미지 ${image.id}`"
            class="w-full aspect-square object-cover bg-gray-50"
            loading="lazy"
          />
          <div class="px-2 pt-2">
            <select
              :value="image.category_id ?? ''"
              class="w-full text-xs border border-gray-300 rounded px-1 py-1"
              :aria-label="`이미지 ${image.id} 카테고리`"
              @change="changeCategory(image, $event)"
            >
              <option value="">미분류</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name_ko }}</option>
            </select>
          </div>
          <div class="flex items-center justify-between gap-1 p-2">
            <button
              type="button"
              class="text-xs font-medium"
              :class="image.is_active ? 'text-green-600' : 'text-gray-400'"
              :aria-pressed="image.is_active"
              @click="toggle(image)"
            >
              {{ image.is_active ? '노출 중' : '숨김' }}
            </button>
            <button type="button" class="text-xs font-medium text-red-600" @click="remove(image)">
              삭제
            </button>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
