<script setup lang="ts">
import { computed } from 'vue'

/**
 * 라디오 — 생김새는 버튼, 동작은 라디오.
 * 네이티브 input 을 숨겨 두고 면만 그리므로 방향키 이동·스크린리더는 그대로다.
 */
interface Props {
  modelValue: string | number | null
  value: string | number
  /** 같은 그룹끼리 묶어야 방향키 이동이 된다 */
  name?: string
  disabled?: boolean
}
const props = withDefaults(defineProps<Props>(), { name: undefined, disabled: false })
const emit = defineEmits<{ 'update:modelValue': [value: string | number] }>()

const checked = computed(() => props.modelValue === props.value)
</script>

<template>
  <label :class="disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'">
    <input
      type="radio"
      class="peer sr-only"
      :name="name"
      :value="value"
      :checked="checked"
      :disabled="disabled"
      @change="emit('update:modelValue', value)"
    />
    <span
      class="flex h-10 items-center justify-center rounded-control border px-3 text-body-sm transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
      :class="
        checked
          ? 'border-primary bg-primary font-semibold text-white'
          : 'border-line-strong bg-white text-ink-2 hover:border-ink-3 hover:text-ink'
      "
    >
      <slot />
    </span>
  </label>
</template>
