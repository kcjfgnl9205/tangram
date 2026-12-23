<script setup lang="ts">
import { ref, computed } from 'vue'
import { useModalStore } from '@/shared/stores/modal.store'
import { updatePentomino } from '@/entities/pentomino/api/pentomino.api'
import type { Pentomino } from '@/shared/types/types'
import { useToastStore } from '@/shared/stores'

const toast = useToastStore()

interface Props {
  pentomino: Pentomino
  onSuccess?: () => void
}

const props = defineProps<Props>()
const modalStore = useModalStore()

// 사용자 생성 도안은 key 가 비어 있다 — 운영자가 추천으로 승격하며 채운다
const key = ref(props.pentomino.key ?? '')
const difficulty = ref(props.pentomino.difficulty)
const showAnswerPreview = ref(props.pentomino.show_answer_preview)
const isOfficial = ref(props.pentomino.is_official)
const isLoading = ref(false)
const error = ref<string | null>(null)

const isDirty = computed(
  () =>
    key.value !== (props.pentomino.key ?? '') ||
    difficulty.value !== props.pentomino.difficulty ||
    showAnswerPreview.value !== props.pentomino.show_answer_preview ||
    isOfficial.value !== props.pentomino.is_official,
)

const handleSave = async () => {
  error.value = null

  // 추천 도안은 key 로 translation_meta 의 다국어 제목을 찾는다. 모두의 도안은 원문 title 을 쓰므로 비워도 된다.
  if (isOfficial.value && !key.value.trim()) {
    error.value = '추천 도안은 key를 입력해야 합니다 (메타데이터에 번역 등록 후 입력)'
    return
  }

  isLoading.value = true
  try {
    const result = await updatePentomino(props.pentomino.id, {
      key: key.value.trim() || null,
      difficulty: difficulty.value,
      show_answer_preview: showAnswerPreview.value,
      is_official: isOfficial.value,
    })

    if (result.error) {
      error.value = result.error
    } else {
      toast.add('저장되었습니다', 'success')
      props.onSuccess?.()
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Save failed'
    console.error('handleSave error:', err)
  } finally {
    isLoading.value = false
  }
}

const handleClose = () => {
  modalStore.onClose()
}
</script>

<template>
  <div class="flex justify-center gap-2 min-w-96 min-h-96">
    <div class="bg-white rounded-panel shadow-modal max-w-md w-full max-h-[90vh] overflow-y-auto">
      <!-- 헤더 -->
      <div
        class="sticky top-0 bg-white border-b border-line px-6 py-4 flex justify-between items-center"
      >
        <h2 class="text-heading-md text-ink">펜토미노 편집</h2>
        <button class="text-ink-3 hover:text-ink-2 transition-colors" @click="handleClose">
          ✕
        </button>
      </div>

      <!-- 내용 -->
      <div class="p-6 space-y-4">
        <div
          v-if="error"
          class="p-3 bg-red-50 border border-red-200 rounded-control text-red-700 text-sm"
        >
          {{ error }}
        </div>

        <!-- 작성자 원문 제목 (모두의 도안) -->
        <div v-if="pentomino.title">
          <span class="block text-sm font-medium text-ink-2 mb-1">작성자 제목</span>
          <p class="text-sm text-ink">{{ pentomino.title }}</p>
        </div>

        <div class="flex items-center">
          <input
            id="pentominoIsOfficial"
            v-model="isOfficial"
            type="checkbox"
            class="w-4 h-4 rounded border-line-strong cursor-pointer"
            :disabled="isLoading"
          />
          <label
            for="pentominoIsOfficial"
            class="ml-2 text-sm font-medium text-ink-2 cursor-pointer"
          >
            추천 도안으로 노출
          </label>
        </div>

        <div>
          <label for="pentominoKey" class="block text-sm font-medium text-ink-2 mb-1">
            Key <span v-if="isOfficial" class="text-red-600">*</span>
          </label>
          <input
            id="pentominoKey"
            v-model="key"
            type="text"
            class="input-base"
            :disabled="isLoading"
            aria-describedby="pentominoKeyHint"
          />
          <p id="pentominoKeyHint" class="mt-1 text-caption text-ink-3">
            메타데이터 메뉴에 등록한 번역 key. 추천 도안은 필수, 모두의 도안은 비워 두면 작성자
            제목이 그대로 보입니다.
          </p>
        </div>

        <div>
          <label for="pentominoDifficulty" class="block text-sm font-medium text-ink-2 mb-1">
            난이도
          </label>
          <select
            id="pentominoDifficulty"
            v-model.number="difficulty"
            class="input-base"
            :disabled="isLoading"
          >
            <option :value="1">1 - 매우 쉬움</option>
            <option :value="2">2 - 쉬움</option>
            <option :value="3">3 - 보통</option>
            <option :value="4">4 - 어려움</option>
            <option :value="5">5 - 매우 어려움</option>
          </select>
        </div>

        <div class="flex items-center">
          <input
            id="pentominoShowAnswerPreview"
            v-model="showAnswerPreview"
            type="checkbox"
            class="w-4 h-4 rounded border-line-strong cursor-pointer"
            :disabled="isLoading"
          />
          <label
            for="pentominoShowAnswerPreview"
            class="ml-2 text-sm font-medium text-ink-2 cursor-pointer"
          >
            답변 미리보기 표시
          </label>
        </div>
      </div>

      <!-- 푸터 -->
      <div class="sticky bottom-0 bg-white border-t border-line px-6 py-4 flex gap-3 justify-end">
        <button
          :disabled="isLoading"
          class="px-4 py-2 text-sm font-medium text-ink-2 border border-line-strong rounded-control hover:bg-surface-sub disabled:opacity-50 transition-colors"
          @click="handleClose"
        >
          취소
        </button>
        <button
          :disabled="isLoading || !isDirty"
          class="px-4 py-2 text-sm font-medium text-white bg-primary rounded-control hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          @click="handleSave"
        >
          {{ isLoading ? '저장 중...' : '저장' }}
        </button>
      </div>
    </div>
  </div>
</template>
