<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  createImage,
  deleteImage,
  fetchImages,
  fetchPixabayFile,
  toggleImage,
  type PixabayHit,
} from '@/entities/sliding/api/sliding.api'
import SlidingImageRankingModal from './SlidingImageRankingModal.vue'
import SlidingPixabayModal from './SlidingPixabayModal.vue'
import { useModalStore } from '@/shared/stores'
import { slidingImageSrc } from '@/entities/sliding/lib'
import { uploadToR2 } from '@/shared/lib/r2'
import { MIN_SOURCE, toSquareImages } from '@/shared/lib/squareImage'
import type { SlidingImage } from '@/shared/types/types'
import { useConfirm } from '@/shared/modal'

const confirm = useConfirm()
const modalStore = useModalStore()

const images = ref<SlidingImage[]>([])
const isLoading = ref(false)
const uploading = ref(false)
const error = ref<string | null>(null)

const fileInput = ref<HTMLInputElement | null>(null)
const picked = ref<File[]>([])
const previews = ref<string[]>([])

const activeCount = computed(() => images.value.filter((i) => i.is_active).length)

/** 랭킹을 펼쳐 볼 그림 — 목록을 떠나지 않고 그 자리에서 연다 */
const openRanking = (image: SlidingImage) => modalStore.onOpen(SlidingImageRankingModal, { image })

async function load() {
  isLoading.value = true
  const result = await fetchImages()
  error.value = result.error ?? null
  images.value = result.images
  isLoading.value = false
}
onMounted(load)

function clearForm() {
  previews.value.forEach((url) => URL.revokeObjectURL(url))
  previews.value = []
  picked.value = []
}

function handleFile(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  if (!files.length) return
  error.value = null
  clearForm()
  picked.value = files
  previews.value = files.map((file) => URL.createObjectURL(file))
}

/**
 * 자르기 → 업로드 → 등록. 자르는 일을 먼저 끝내므로, 사진이 작아서 쓸 수 없으면
 * 네트워크를 타기 전에 멈춘다. 한 장이 실패해도 나머지는 계속 올리고 끝에 모아서 알린다.
 */
async function saveOne(file: File, hit?: PixabayHit): Promise<string | null> {
  try {
    const { full, thumb } = await toSquareImages(file)
    const [uploadedFull, uploadedThumb] = await Promise.all([
      uploadToR2(full, 'sliding'),
      uploadToR2(thumb, 'sliding/thumb'),
    ])
    const result = await createImage({
      imageUrl: uploadedFull.fileName,
      thumbnailUrl: uploadedThumb.fileName,
      ...(hit
        ? { source: 'pixabay', sourceId: hit.id, sourceUrl: hit.pageUrl, author: hit.author }
        : {}),
    })
    return result.error ?? null
  } catch (e) {
    return e instanceof Error ? e.message : '업로드에 실패했습니다'
  }
}

async function save() {
  if (!picked.value.length) return
  error.value = null
  uploading.value = true
  const failures: string[] = []
  for (const file of picked.value) {
    const message = await saveOne(file)
    if (message) failures.push(`${file.name}: ${message}`)
  }
  uploading.value = false
  if (failures.length) error.value = failures.join('\n')
  clearForm()
  await load()
}

// ───────────── Pixabay 가져오기 ─────────────
//
// 받아 온 뒤로는 파일로 올리는 길과 똑같다 — 같은 saveOne 을 탄다.
const openPixabay = () => modalStore.onOpen(SlidingPixabayModal, { onPick: importFromPixabay })
const importing = ref('')

async function importFromPixabay(hits: PixabayHit[]) {
  modalStore.onClose()
  error.value = null
  uploading.value = true
  const failures: string[] = []

  for (const [index, hit] of hits.entries()) {
    importing.value = `${index + 1} / ${hits.length}`
    try {
      const file = await fetchPixabayFile(hit)
      const message = await saveOne(file, hit)
      if (message) failures.push(`${hit.id}: ${message}`)
    } catch (e) {
      failures.push(`${hit.id}: ${e instanceof Error ? e.message : '받지 못했습니다'}`)
    }
  }

  importing.value = ''
  uploading.value = false
  if (failures.length) error.value = failures.join('\n')
  await load()
}

async function toggle(image: SlidingImage) {
  const next = !image.is_active
  const result = await toggleImage(image.id, next)
  if (result.error) {
    error.value = result.error
    return
  }
  image.is_active = next
}

async function remove(image: SlidingImage) {
  const ok = await confirm({
    title: '이 그림을 삭제할까요?',
    confirmText: '삭제',
    variant: 'danger',
  })
  if (!ok) return
  const result = await deleteImage(image.id)
  if (result.error) {
    error.value = result.error
    return
  }
  await load()
}
</script>

<template>
  <div class="space-y-6">
    <p class="text-sm text-ink-3">
      노출 중 {{ activeCount }}장. 사용자는 여기 올린 그림 중에서 골라 풀 수 있습니다. 올린 사진은
      가운데를 기준으로 <strong>정사각으로 잘려</strong> 저장되므로, 중요한 부분이 가운데 오도록
      준비해 주세요. 짧은 변이 {{ MIN_SOURCE }}px 이상이어야 합니다 — 6×6 에서 한 칸이 그 1/6 로
      줄어듭니다.
    </p>

    <div
      v-if="error"
      class="p-3 bg-red-50 border border-red-200 rounded-control text-red-700 text-sm whitespace-pre-line"
      role="alert"
    >
      {{ error }}
    </div>

    <!-- 새 그림 -->
    <section class="p-4 border border-line rounded-control">
      <div class="flex items-center justify-between gap-3 flex-wrap">
        <h2 class="text-heading-md text-ink">그림 추가</h2>
        <div class="flex gap-2">
          <button
            type="button"
            class="px-3 py-2 text-sm font-medium text-ink-2 border border-line-strong rounded-control hover:bg-surface-sub disabled:opacity-50"
            :disabled="uploading"
            @click="fileInput?.click()"
          >
            사진 선택
          </button>
          <button
            type="button"
            class="px-3 py-2 text-sm font-medium text-ink-2 border border-line-strong rounded-control hover:bg-surface-sub disabled:opacity-50"
            :disabled="uploading"
            @click="openPixabay()"
          >
            Pixabay 에서 가져오기
          </button>
          <button
            type="button"
            class="px-4 py-2 text-sm font-medium text-white bg-primary rounded-control hover:bg-primary-hover disabled:opacity-50 transition-colors"
            :disabled="picked.length === 0 || uploading"
            @click="save"
          >
            {{ uploading ? `올리는 중… ${importing}` : `${picked.length}장 등록` }}
          </button>
          <button
            v-if="picked.length"
            type="button"
            class="px-3 py-2 text-sm font-medium text-ink-3 rounded-control hover:bg-surface-sub"
            :disabled="uploading"
            @click="clearForm"
          >
            취소
          </button>
        </div>
        <input
          ref="fileInput"
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          class="sr-only"
          aria-label="퍼즐 그림 파일 선택"
          @change="handleFile"
        />
      </div>

      <ul
        v-if="previews.length"
        class="mt-4 grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-2 list-none p-0"
      >
        <li v-for="(url, i) in previews" :key="url">
          <img
            :src="url"
            :alt="`고른 사진 ${i + 1} 미리보기`"
            class="w-full aspect-square object-cover rounded-control border border-line bg-surface-sub"
          />
        </li>
      </ul>
      <p v-else class="mt-3 text-sm text-ink-3">
        여러 장을 한 번에 고를 수 있습니다. 가운데를 기준으로 정사각으로 잘립니다.
      </p>
    </section>

    <!-- 목록 -->
    <section>
      <p v-if="isLoading" class="py-16 text-center text-ink-3">불러오는 중…</p>
      <p v-else-if="images.length === 0" class="py-16 text-center text-ink-3">
        등록된 그림이 없습니다.
      </p>
      <ul v-else class="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3 list-none p-0">
        <li
          v-for="image in images"
          :key="image.id"
          class="border border-line rounded-control overflow-hidden"
          :class="image.is_active ? '' : 'opacity-50'"
        >
          <img
            :src="slidingImageSrc(image.thumbnail_url)"
            :alt="`퍼즐 그림 ${image.id}`"
            class="w-full aspect-square object-cover bg-surface-sub"
            loading="lazy"
          />
          <div class="p-2">
            <div class="flex items-center justify-between gap-1">
              <button
                type="button"
                class="text-xs font-medium"
                :class="image.is_active ? 'text-green-600' : 'text-ink-3'"
                :aria-pressed="image.is_active"
                @click="toggle(image)"
              >
                {{ image.is_active ? '노출 중' : '숨김' }}
              </button>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="text-xs font-medium text-primary"
                  @click="openRanking(image)"
                >
                  랭킹
                </button>
                <button
                  type="button"
                  class="text-xs font-medium text-red-600"
                  @click="remove(image)"
                >
                  삭제
                </button>
              </div>
            </div>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
