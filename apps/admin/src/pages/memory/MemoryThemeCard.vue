<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import {
  createCardImage,
  deleteCardImage,
  deleteTheme,
  toggleCardImage,
  updateBackImage,
  updateTheme,
} from '@/entities/memory/api/memory.api'
import { memoryImageSrc } from '@/entities/memory/lib'
import { uploadToR2, validateImageFile } from '@/shared/lib/r2'
import { useConfirm } from '@/shared/modal'
import { useModalStore } from '@/shared/stores'
import type { MemoryCardImage, MemoryTheme } from '@/shared/types/types'
import MemoryThemeModal from './MemoryThemeModal.vue'

/** 테마 하나의 뒷면과 앞면 카드 목록 */
interface Props {
  /** null 이면 '테마 없음' — 뒷면은 모든 테마의 기본값이 된다 */
  theme: MemoryTheme | null
  backUrl: string | null
  images: MemoryCardImage[]
}
const props = defineProps<Props>()
const selectedIds = defineModel<number[]>('selectedIds', { required: true })
const emit = defineEmits<{ changed: [] }>()

const confirm = useConfirm()
const modalStore = useModalStore()

const cardInput = useTemplateRef<HTMLInputElement>('cardInput')
const backInput = useTemplateRef<HTMLInputElement>('backInput')
const isBusy = ref(false)
const error = ref<string | null>(null)

const name = computed(() => props.theme?.name_ko ?? '테마 없음')
const activeCount = computed(() => props.images.filter((image) => image.is_active).length)

/** 저장을 마치면 부모가 목록을 다시 받는다 */
async function run(action: () => Promise<{ error?: string }>) {
  isBusy.value = true
  error.value = null
  const result = await action()
  if (result.error) error.value = result.error
  else emit('changed')
  isBusy.value = false
}

const saveBack = (url: string | null) =>
  props.theme ? updateTheme(props.theme.id, { back_image_url: url }) : updateBackImage(url)

async function uploadOne(file: File, save: (fileName: string) => Promise<{ error?: string }>) {
  const invalid = validateImageFile(file)
  if (invalid) return invalid
  try {
    const { fileName } = await uploadToR2(file, 'memory')
    return (await save(fileName)).error
  } catch (e) {
    return e instanceof Error ? e.message : '업로드 실패'
  }
}

/** 고른 파일을 차례로 올린다. 실패한 파일만 모아서 알리고 나머지는 저장한다 */
async function upload(event: Event, save: (fileName: string) => Promise<{ error?: string }>) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  if (!files.length) return

  isBusy.value = true
  error.value = null
  const failures: string[] = []
  for (const file of files) {
    const failure = await uploadOne(file, save)
    if (failure) failures.push(`${file.name}: ${failure}`)
  }
  if (failures.length) error.value = failures.join('\n')
  isBusy.value = false
  emit('changed')
}

const uploadCards = (event: Event) =>
  upload(event, (fileName) => createCardImage(fileName, props.theme?.id ?? null))
const uploadBack = (event: Event) => upload(event, saveBack)

async function resetBack() {
  const ok = await confirm({
    title: '뒷면 이미지를 되돌릴까요?',
    description: props.theme
      ? "이 테마의 뒷면을 지우고 '테마 없음' 의 기본 뒷면을 씁니다."
      : '지금 올린 이미지를 지우고 기본 디자인으로 돌아갑니다.',
    confirmText: '되돌리기',
    variant: 'danger',
  })
  if (ok) await run(() => saveBack(null))
}

async function removeImage(image: MemoryCardImage) {
  const ok = await confirm({
    title: '카드 이미지를 삭제할까요?',
    confirmText: '삭제',
    variant: 'danger',
  })
  if (ok) await run(() => deleteCardImage(image.id))
}

async function removeTheme(theme: MemoryTheme) {
  const ok = await confirm({
    title: `'${theme.name_ko}' 테마를 삭제할까요?`,
    description: "앞면 카드는 지워지지 않고 '테마 없음' 으로 옮겨집니다. 테마 뒷면은 사라집니다.",
    confirmText: '삭제',
    variant: 'danger',
  })
  if (ok) await run(() => deleteTheme(theme.id))
}

const editTheme = (theme: MemoryTheme) =>
  modalStore.onOpen(MemoryThemeModal, { theme, onSaved: () => emit('changed') })
</script>

<template>
  <article
    class="rounded-card border border-line bg-white p-5"
    :aria-label="`${name} 테마`"
    :aria-busy="isBusy"
  >
    <header class="flex flex-wrap items-center gap-3">
      <h3 class="text-base font-semibold text-ink">{{ name }}</h3>
      <p class="flex-1 text-xs text-ink-3">
        <template v-if="theme">{{ theme.name_en }} · {{ theme.name_ja }} · </template>
        앞면 {{ images.length }}장 (노출 {{ activeCount }}장)
      </p>
      <template v-if="theme">
        <button
          type="button"
          class="text-sm font-medium"
          :class="theme.is_active ? 'text-green-600' : 'text-ink-3'"
          :aria-pressed="theme.is_active"
          :disabled="isBusy"
          @click="run(() => updateTheme(theme!.id, { is_active: !theme!.is_active }))"
        >
          {{ theme.is_active ? '노출 중' : '숨김' }}
        </button>
        <button type="button" class="text-sm font-medium text-ink-2" @click="editTheme(theme)">
          이름 수정
        </button>
        <button
          type="button"
          class="text-sm font-medium text-red-600"
          :disabled="isBusy"
          @click="removeTheme(theme)"
        >
          테마 삭제
        </button>
      </template>
    </header>

    <div
      v-if="error"
      class="mt-3 rounded-control border border-red-200 bg-red-50 p-3 text-sm whitespace-pre-line text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <div class="mt-4 flex flex-col gap-6 md:flex-row" :class="{ 'opacity-60': isBusy }">
      <!-- 뒷면 -->
      <div class="w-32 shrink-0">
        <h4 class="mb-2 text-sm font-medium text-ink-2">뒷면</h4>
        <span
          class="grid aspect-square w-full place-items-center overflow-hidden rounded-control border border-line bg-surface-sub"
        >
          <img
            v-if="backUrl"
            :src="memoryImageSrc(backUrl)"
            :alt="`${name} 뒷면`"
            class="h-full w-full object-cover"
          />
          <span v-else class="px-2 text-center text-xs text-ink-3">
            {{ theme ? '기본 뒷면 사용' : '기본 디자인' }}
          </span>
        </span>
        <div class="mt-2 flex justify-between gap-2 text-xs font-medium">
          <button type="button" class="text-primary" :disabled="isBusy" @click="backInput?.click()">
            {{ backUrl ? '변경' : '이미지 선택' }}
          </button>
          <button
            v-if="backUrl"
            type="button"
            class="text-ink-3"
            :disabled="isBusy"
            @click="resetBack"
          >
            기본으로
          </button>
        </div>
        <input
          ref="backInput"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          class="hidden"
          :aria-label="`${name} 뒷면 이미지 파일 선택`"
          @change="uploadBack"
        />
      </div>

      <!-- 앞면 -->
      <div class="min-w-0 flex-1">
        <h4 class="mb-2 text-sm font-medium text-ink-2">앞면 카드</h4>
        <ul class="grid list-none grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-3 p-0">
          <li>
            <button
              type="button"
              class="grid aspect-square w-full place-items-center rounded-control border border-dashed border-line-strong text-sm font-medium text-ink-3 transition-colors hover:border-primary hover:text-primary"
              :disabled="isBusy"
              title="PNG · JPG · WEBP · SVG, 파일당 최대 2MB"
              @click="cardInput?.click()"
            >
              {{ isBusy ? '처리 중…' : '+ 카드 추가' }}
            </button>
          </li>
          <li
            v-for="image in images"
            :key="image.id"
            class="overflow-hidden rounded-control border"
            :class="selectedIds.includes(image.id) ? 'border-primary' : 'border-line'"
          >
            <label class="relative block cursor-pointer">
              <img
                :src="memoryImageSrc(image.image_url)"
                alt=""
                class="aspect-square w-full bg-surface-sub object-cover"
                :class="{ 'opacity-40': !image.is_active }"
                loading="lazy"
              />
              <input
                v-model="selectedIds"
                type="checkbox"
                :value="image.id"
                class="absolute top-2 left-2 h-4 w-4"
                :aria-label="`카드 ${image.id} 선택`"
              />
            </label>
            <div class="flex items-center justify-between gap-1 p-2 text-xs font-medium">
              <button
                type="button"
                :class="image.is_active ? 'text-green-600' : 'text-ink-3'"
                :aria-pressed="image.is_active"
                :disabled="isBusy"
                @click="run(() => toggleCardImage(image.id, !image.is_active))"
              >
                {{ image.is_active ? '노출 중' : '숨김' }}
              </button>
              <button
                type="button"
                class="text-red-600"
                :disabled="isBusy"
                @click="removeImage(image)"
              >
                삭제
              </button>
            </div>
          </li>
        </ul>
        <input
          ref="cardInput"
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          class="hidden"
          :aria-label="`${name} 앞면 이미지 파일 선택`"
          @change="uploadCards"
        />
      </div>
    </div>
  </article>
</template>
