<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { createTheme, updateTheme } from '@/entities/memory/api/memory.api'
import type { MemoryTheme } from '@/shared/types/types'

/** 테마 이름 — 새로 만들거나 고친다. 게임 화면에 언어별로 그대로 보인다 */
interface Props {
  theme?: MemoryTheme | null
}
const props = withDefaults(defineProps<Props>(), { theme: null })
const emit = defineEmits<{ close: []; saved: [] }>()

const FIELDS = [
  { key: 'name_ko', label: '한국어' },
  { key: 'name_en', label: 'English' },
  { key: 'name_ja', label: '日本語' },
] as const

const names = reactive({
  name_ko: props.theme?.name_ko ?? '',
  name_en: props.theme?.name_en ?? '',
  name_ja: props.theme?.name_ja ?? '',
})
const isSaving = ref(false)
const error = ref<string | null>(null)
const canSave = computed(() => FIELDS.every(({ key }) => names[key].trim()))

async function save() {
  if (!canSave.value || isSaving.value) return
  isSaving.value = true
  error.value = null
  const values = {
    name_ko: names.name_ko.trim(),
    name_en: names.name_en.trim(),
    name_ja: names.name_ja.trim(),
  }
  const result = props.theme ? await updateTheme(props.theme.id, values) : await createTheme(values)
  isSaving.value = false
  if (!result.success) {
    error.value = result.error ?? '저장에 실패했습니다'
    return
  }
  emit('saved')
  emit('close')
}
</script>

<template>
  <form
    class="w-96 max-w-full rounded-panel bg-white shadow-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="memory-theme-title"
    @submit.prevent="save"
  >
    <h3
      id="memory-theme-title"
      class="border-b border-line px-5 py-4 text-base font-semibold text-ink"
    >
      {{ theme ? '테마 이름 수정' : '테마 추가' }}
    </h3>

    <div class="space-y-3 px-5 py-4">
      <div
        v-if="error"
        class="rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        role="alert"
      >
        {{ error }}
      </div>
      <div v-for="field in FIELDS" :key="field.key">
        <label :for="`memory-theme-${field.key}`" class="mb-1 block text-sm font-medium text-ink-2">
          {{ field.label }} <span class="text-red-600">*</span>
        </label>
        <input
          :id="`memory-theme-${field.key}`"
          v-model="names[field.key]"
          type="text"
          maxlength="20"
          required
          class="input-base"
        />
      </div>
    </div>

    <div class="flex justify-end gap-2 border-t border-line px-5 py-4">
      <button type="button" class="btn-secondary text-sm" @click="emit('close')">취소</button>
      <button
        type="submit"
        class="btn-primary text-sm disabled:opacity-50"
        :disabled="!canSave || isSaving"
      >
        {{ isSaving ? '저장 중...' : '저장' }}
      </button>
    </div>
  </form>
</template>
