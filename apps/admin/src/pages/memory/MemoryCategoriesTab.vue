<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import {
  createCategory,
  deleteCategory,
  fetchCardImages,
  fetchCategories,
  updateCategory,
} from '@/entities/memory/api/memory.api'
import { maxSizeFor, memoryImageSrc } from '@/entities/memory/lib'
import { uploadToR2, validateImageFile } from '@/shared/lib/r2'
import type { MemoryCategory } from '@/shared/types/types'

const categories = ref<MemoryCategory[]>([])
const counts = ref<Record<number, number>>({})
const uncategorized = ref(0)
const isLoading = ref(false)
const error = ref<string | null>(null)

const emptyForm = () => ({ name_ko: '', name_en: '', name_ja: '', sort_order: 0 })
const form = reactive(emptyForm())
const editingId = ref<number | null>(null)
const backInput = ref<HTMLInputElement | null>(null)
// 뒷면을 올리는 중인 카테고리 id
const uploadingId = ref<number | null>(null)
const backTarget = ref<MemoryCategory | null>(null)
const isEdit = computed(() => editingId.value !== null)

async function load() {
  isLoading.value = true
  const [cats, imgs] = await Promise.all([fetchCategories(), fetchCardImages()])
  error.value = cats.error ?? imgs.error ?? null
  categories.value = cats.categories

  const next: Record<number, number> = {}
  let none = 0
  for (const img of imgs.images.filter((i) => i.is_active)) {
    if (img.category_id === null) none += 1
    else next[img.category_id] = (next[img.category_id] ?? 0) + 1
  }
  counts.value = next
  uncategorized.value = none
  isLoading.value = false
}
onMounted(load)

function resetForm() {
  Object.assign(form, emptyForm())
  editingId.value = null
}

function startEdit(c: MemoryCategory) {
  editingId.value = c.id
  Object.assign(form, {
    name_ko: c.name_ko,
    name_en: c.name_en,
    name_ja: c.name_ja,
    sort_order: c.sort_order,
  })
}

async function save() {
  const payload = {
    name_ko: form.name_ko.trim(),
    name_en: form.name_en.trim(),
    name_ja: form.name_ja.trim(),
    sort_order: Number(form.sort_order) || 0,
  }
  if (!payload.name_ko || !payload.name_en || !payload.name_ja) {
    error.value = '한국어 · 영어 · 일본어 이름을 모두 입력해주세요'
    return
  }
  error.value = null
  const result =
    editingId.value === null
      ? await createCategory(payload)
      : await updateCategory(editingId.value, payload)
  if (result.error) {
    error.value = result.error
    return
  }
  resetForm()
  await load()
}

async function toggle(c: MemoryCategory) {
  const next = !c.is_active
  const result = await updateCategory(c.id, { is_active: next })
  if (result.error) {
    error.value = result.error
    return
  }
  c.is_active = next
}

async function remove(c: MemoryCategory) {
  if (!confirm(`'${c.name_ko}' 카테고리를 삭제하시겠습니까?\n속한 이미지는 '미분류'가 됩니다.`)) return
  const result = await deleteCategory(c.id)
  if (result.error) {
    error.value = result.error
    return
  }
  if (editingId.value === c.id) resetForm()
  await load()
}

function pickBack(c: MemoryCategory) {
  backTarget.value = c
  backInput.value?.click()
}

async function handleBackFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  const target = backTarget.value
  input.value = ''
  if (!file || !target) return

  const invalid = validateImageFile(file)
  if (invalid) {
    error.value = invalid
    return
  }
  error.value = null
  uploadingId.value = target.id
  try {
    const { fileName } = await uploadToR2(file, 'memory')
    const result = await updateCategory(target.id, { back_image_url: fileName })
    if (result.error) error.value = result.error
    else target.back_image_url = fileName
  } catch (e) {
    error.value = e instanceof Error ? e.message : '업로드에 실패했습니다'
  } finally {
    uploadingId.value = null
  }
}

async function clearBack(c: MemoryCategory) {
  const result = await updateCategory(c.id, { back_image_url: null })
  if (result.error) {
    error.value = result.error
    return
  }
  c.back_image_url = null
}

const levelHint = (count: number) => {
  const n = maxSizeFor(count)
  return n === 0 ? '플레이 불가' : `최대 ${n}×${n}`
}
</script>

<template>
  <div class="space-y-4">
    <p class="text-sm text-gray-500">
      한 판에는 선택한 카테고리의 이미지만 나옵니다. 카테고리가 하나라도 있으면 사용자에게
      카테고리 선택(+ 랜덤)이 보이고, 없으면 선택 단계가 생략됩니다. 미분류 이미지는
      '랜덤(전체)'에서만 쓰입니다. 카드 뒷면은 카테고리에 설정한 것이 우선이고, 없으면 '카드 이미지' 탭의
      기본 뒷면(그것도 없으면 기본 디자인)을 씁니다. 랜덤에서는 기본 뒷면이 쓰입니다.
    </p>

    <div
      v-if="error"
      class="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm"
      role="alert"
    >
      {{ error }}
    </div>

    <form class="grid grid-cols-2 md:grid-cols-5 gap-2 items-end" @submit.prevent="save">
      <div>
        <label for="cat-ko" class="block text-sm font-medium text-gray-700 mb-1">한국어</label>
        <input id="cat-ko" v-model="form.name_ko" maxlength="20" placeholder="동물" class="input-base" />
      </div>
      <div>
        <label for="cat-en" class="block text-sm font-medium text-gray-700 mb-1">English</label>
        <input id="cat-en" v-model="form.name_en" maxlength="20" placeholder="Animals" class="input-base" />
      </div>
      <div>
        <label for="cat-ja" class="block text-sm font-medium text-gray-700 mb-1">日本語</label>
        <input id="cat-ja" v-model="form.name_ja" maxlength="20" placeholder="動物" class="input-base" />
      </div>
      <div>
        <label for="cat-order" class="block text-sm font-medium text-gray-700 mb-1">순서</label>
        <input id="cat-order" v-model.number="form.sort_order" type="number" class="input-base" />
      </div>
      <div class="flex gap-2">
        <button
          type="submit"
          class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
        >
          {{ isEdit ? '저장' : '+ 추가' }}
        </button>
        <button
          v-if="isEdit"
          type="button"
          class="px-3 py-2 text-sm font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          @click="resetForm"
        >
          취소
        </button>
      </div>
    </form>

    <p v-if="isLoading" class="py-16 text-center text-gray-500">불러오는 중…</p>
    <p v-else-if="categories.length === 0" class="py-16 text-center text-gray-500">
      등록된 카테고리가 없습니다. 없어도 모든 이미지가 하나의 풀로 동작합니다.
    </p>

    <table v-else class="w-full border-collapse">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50">
          <th scope="col" class="table-header w-16">순서</th>
          <th scope="col" class="table-header text-left">이름 (ko / en / ja)</th>
          <th scope="col" class="table-header w-40">카드 뒷면</th>
          <th scope="col" class="table-header">노출 이미지</th>
          <th scope="col" class="table-header">가능한 난이도</th>
          <th scope="col" class="table-header w-24">노출</th>
          <th scope="col" class="table-header w-32">관리</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="c in categories"
          :key="c.id"
          class="border-b border-gray-200"
          :class="c.is_active ? '' : 'opacity-50'"
        >
          <td class="table-cell text-center tabular-nums">{{ c.sort_order }}</td>
          <td class="table-cell">
            <span class="font-medium">{{ c.name_ko }}</span>
            <span class="text-gray-500"> / {{ c.name_en }} / {{ c.name_ja }}</span>
          </td>
          <td class="table-cell">
            <div class="flex items-center gap-2">
              <span
                class="grid place-items-center shrink-0 w-10 h-10 border border-gray-200 rounded bg-gray-50 overflow-hidden"
              >
                <img
                  v-if="c.back_image_url"
                  :src="memoryImageSrc(c.back_image_url)"
                  :alt="`${c.name_ko} 뒷면`"
                  class="w-full h-full object-cover"
                />
                <span v-else class="text-[10px] text-gray-400">기본</span>
              </span>
              <div class="flex flex-col items-start gap-0.5">
                <button
                  type="button"
                  class="text-xs font-medium text-blue-600 disabled:opacity-50"
                  :disabled="uploadingId === c.id"
                  @click="pickBack(c)"
                >
                  {{ uploadingId === c.id ? '업로드 중…' : c.back_image_url ? '변경' : '설정' }}
                </button>
                <button
                  v-if="c.back_image_url"
                  type="button"
                  class="text-xs text-gray-500"
                  @click="clearBack(c)"
                >
                  기본으로
                </button>
              </div>
            </div>
          </td>
          <td class="table-cell text-center tabular-nums">{{ counts[c.id] ?? 0 }}장</td>
          <td class="table-cell text-center text-xs text-gray-600">
            {{ levelHint(counts[c.id] ?? 0) }}
          </td>
          <td class="table-cell text-center">
            <button
              type="button"
              class="text-sm font-medium"
              :class="c.is_active ? 'text-green-600' : 'text-gray-400'"
              :aria-pressed="c.is_active"
              @click="toggle(c)"
            >
              {{ c.is_active ? '노출 중' : '숨김' }}
            </button>
          </td>
          <td class="table-cell">
            <div class="flex gap-2 justify-center">
              <button class="btn-primary text-xs py-2" @click="startEdit(c)">수정</button>
              <button class="btn-danger text-xs py-2" @click="remove(c)">삭제</button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <input
      ref="backInput"
      type="file"
      accept="image/png,image/jpeg,image/webp,image/svg+xml"
      class="sr-only"
      aria-label="카테고리 뒷면 이미지 파일 선택"
      @change="handleBackFile"
    />

    <p v-if="!isLoading" class="text-xs text-gray-500">
      미분류 이미지(노출 중): {{ uncategorized }}장
    </p>
  </div>
</template>
