<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  createCardImage,
  deleteCardImage,
  fetchBackImage,
  fetchCardImages,
  toggleCardImage,
  updateBackImage,
} from '@/entities/memory/api/memory.api'
import { memoryImageSrc } from '@/entities/memory/lib'
import { uploadToR2, validateImageFile } from '@/shared/lib/r2'
import type { MemoryCardImage } from '@/shared/types/types'
import { useConfirm } from '@/shared/modal'

const emit = defineEmits<{ 'update:activeCount': [count: number] }>()

const confirm = useConfirm()

const images = ref<MemoryCardImage[]>([])
const backUrl = ref<string | null>(null)
const isLoading = ref(false)
const uploading = ref(false)
const error = ref<string | null>(null)

const cardInput = ref<HTMLInputElement | null>(null)
const backInput = ref<HTMLInputElement | null>(null)

const activeCount = computed(() => images.value.filter((i) => i.is_active).length)

async function load() {
  isLoading.value = true
  const [list, back] = await Promise.all([fetchCardImages(), fetchBackImage()])
  error.value = list.error ?? back.error ?? null
  if (!list.error) images.value = list.images
  backUrl.value = back.url
  isLoading.value = false
  if (!list.error) emit('update:activeCount', activeCount.value)
}
onMounted(load)
watch(activeCount, (count) => emit('update:activeCount', count))

/** 선택한 파일을 R2 에 올린 뒤 handler 로 넘긴다. 실패한 파일은 모아서 알린다 */
async function uploadFiles(
  files: File[],
  handler: (fileName: string) => Promise<string | undefined>,
) {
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
  await uploadFiles(files, async (fileName) => (await createCardImage(fileName)).error)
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
  const ok = await confirm({
    title: '뒷면 이미지를 되돌릴까요?',
    description: '지금 올린 이미지를 지우고 기본 디자인으로 돌아갑니다.',
    confirmText: '되돌리기',
    variant: 'danger',
  })
  if (!ok) return
  const result = await updateBackImage(null)
  if (result.error) error.value = result.error
  else backUrl.value = null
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
  const ok = await confirm({
    title: '카드 이미지를 삭제할까요?',
    confirmText: '삭제',
    variant: 'danger',
  })
  if (!ok) return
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
      class="p-3 bg-red-50 border border-red-200 rounded-control text-red-700 text-sm whitespace-pre-line"
      role="alert"
    >
      {{ error }}
    </div>

    <!-- 뒷면 -->
    <section>
      <h2 class="text-heading-md text-ink">기본 카드 뒷면</h2>
      <p class="mt-1 text-xs text-ink-3">
        모든 카드의 뒷면입니다. 비우면 기본 디자인이 표시됩니다.
      </p>
      <div class="mt-3 flex items-center gap-4">
        <span
          class="grid place-items-center w-20 h-20 border border-line rounded-control bg-surface-sub overflow-hidden"
        >
          <img
            v-if="backUrl"
            :src="memoryImageSrc(backUrl)"
            alt="카드 뒷면 미리보기"
            class="w-full h-full object-cover"
          />
          <span v-else class="text-xs text-ink-3">기본</span>
        </span>
        <div class="flex gap-2">
          <button
            type="button"
            class="px-3 py-2 text-sm font-medium text-ink-2 border border-line-strong rounded-control hover:bg-surface-sub disabled:opacity-50"
            :disabled="uploading"
            @click="backInput?.click()"
          >
            {{ backUrl ? '이미지 변경' : '이미지 선택' }}
          </button>
          <button
            v-if="backUrl"
            type="button"
            class="px-3 py-2 text-sm font-medium text-ink-3 rounded-control hover:bg-surface-sub"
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
          <h2 class="text-heading-md text-ink">카드 앞면 이미지</h2>
          <p class="mt-1 text-xs text-ink-3">
            노출 중 {{ activeCount }}장. 게임 시작 시 이 중에서 필요한 만큼 무작위로 뽑습니다. PNG ·
            JPG · WEBP · SVG, 파일당 최대 2MB, 여러 장 한 번에 선택할 수 있습니다.
          </p>
        </div>
        <div class="flex items-end gap-2">
          <button
            type="button"
            class="px-4 py-2 text-sm font-medium text-white bg-primary rounded-control hover:bg-primary-hover disabled:opacity-50 transition-colors"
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

      <p v-if="isLoading" class="py-16 text-center text-ink-3">불러오는 중…</p>
      <p v-else-if="images.length === 0" class="py-16 text-center text-ink-3">
        등록된 카드 이미지가 없습니다.
      </p>
      <ul
        v-else
        class="mt-4 grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3 list-none p-0"
      >
        <li
          v-for="image in images"
          :key="image.id"
          class="border border-line rounded-control overflow-hidden"
          :class="image.is_active ? '' : 'opacity-50'"
        >
          <img
            :src="memoryImageSrc(image.image_url)"
            :alt="`카드 이미지 ${image.id}`"
            class="w-full aspect-square object-cover bg-surface-sub"
            loading="lazy"
          />
          <div class="flex items-center justify-between gap-1 p-2">
            <button
              type="button"
              class="text-xs font-medium"
              :class="image.is_active ? 'text-green-600' : 'text-ink-3'"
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
