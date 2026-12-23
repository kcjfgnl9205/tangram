<script setup lang="ts">
import { computed, useId } from 'vue'
import { Label, ErrorLabel } from '@/shared/ui'
import { Icon } from '@/shared/ui'

export type InputType = 'text' | 'number' | 'email' | 'password'

const props = withDefaults(
  defineProps<{
    type?: InputType
    modelValue: string | number
    label?: string
    disabled?: boolean
    error?: string
    required?: boolean
    icon?: string
  }>(),
  { type: 'text' },
)

// $attrs 를 input 에만 붙인다 — 켜 두면 래퍼 div 에도 같은 속성이 중복으로 달린다
defineOptions({ inheritAttrs: false })

const emit = defineEmits(['update:modelValue'])

// 라벨과 입력을 이어 줄 id. 라벨을 눌러도 포커스가 가야 한다(rules/35)
const inputId = useId()

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  const value = target.value
  emit('update:modelValue', props.type === 'number' ? Number(value) : value)
}

const inputClass = computed(() => {
  return [
    'px-4 py-2 rounded-control outline-none border transition-colors duration-200',
    props.disabled
      ? 'bg-surface-muted text-ink-3 border-line cursor-not-allowed'
      : 'bg-white border-line-strong focus:border-primary',
  ].join(' ')
})
</script>

<template>
  <div class="flex flex-col gap-1">
    <!-- 라벨 + required 표시 -->
    <label v-if="label" :for="inputId" class="flex w-fit items-center gap-1">
      <Icon v-if="icon" :icon="icon" class="h-4 w-4" />
      <Label>{{ label }}</Label>
      <span v-if="required" class="text-sm text-danger">*</span>
    </label>

    <input
      :id="inputId"
      :type="type"
      :value="modelValue"
      :class="inputClass"
      :disabled="disabled"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="error ? `${inputId}-error` : undefined"
      v-bind="$attrs"
      @input="handleInput"
    />
    <ErrorLabel :id="`${inputId}-error`" :error="error" />
  </div>
</template>
