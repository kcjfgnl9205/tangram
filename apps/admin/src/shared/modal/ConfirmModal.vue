<script setup lang="ts">
import Button from '@/shared/ui/Button.vue'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    confirmText?: string
    cancelText?: string
    variant?: 'danger' | 'primary'
    keepOpenOnConfirm?: boolean
    onConfirm?: () => void
  }>(),
  {
    title: '확인',
    confirmText: '확인',
    cancelText: '취소',
    variant: 'primary',
    keepOpenOnConfirm: false,
  },
)

const emit = defineEmits<{
  close: []
}>()

function handleConfirm() {
  // 콜백을 먼저 부른다 — close 가 먼저면 '닫혔다'를 보고 있는 쪽(useConfirm)이
  // 취소로 오해할 여지가 생긴다
  props.onConfirm?.()
  if (!props.keepOpenOnConfirm) emit('close')
}
</script>

<template>
  <div class="w-full max-w-sm bg-white rounded-panel shadow-modal overflow-hidden">
    <!-- 헤더 -->
    <div class="flex items-center justify-between px-6 py-4 border-b border-line">
      <h2 class="text-base font-semibold text-ink">{{ title }}</h2>
      <button
        class="p-1 rounded-control text-ink-3 hover:text-ink-2 hover:bg-surface-muted transition-colors"
        @click="emit('close')"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <!-- 본문 -->
    <div class="px-6 py-5">
      <p v-if="description" class="text-sm text-ink-2 leading-relaxed">{{ description }}</p>
      <slot />
    </div>

    <!-- 푸터 -->
    <div class="flex justify-end gap-2 px-6 py-4 border-t border-line">
      <Button variant="secondary" @click="emit('close')">{{ cancelText }}</Button>
      <Button :variant="variant" @click="handleConfirm">{{ confirmText }}</Button>
    </div>
  </div>
</template>
