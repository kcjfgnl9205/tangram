<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
  }>(),
  {
    variant: 'primary',
    size: 'md',
    type: 'button',
    disabled: false,
    loading: false,
  },
)

const variantClass = {
  primary: 'bg-primary text-white hover:bg-primary-hover focus-visible:ring-primary',
  secondary:
    'bg-white text-ink-2 border border-line-strong hover:bg-surface-sub focus-visible:ring-line-strong',
  danger: 'bg-danger text-white hover:bg-danger-hover focus-visible:ring-danger',
  ghost: 'text-ink-2 hover:bg-surface-muted focus-visible:ring-line',
}

const sizeClass = {
  sm: 'px-3 py-1.5 text-xs rounded-control',
  md: 'px-4 py-2 text-sm rounded-control',
  lg: 'px-5 py-2.5 text-base rounded-control',
}
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    class="inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed"
    :class="[variantClass[variant], sizeClass[size]]"
  >
    <svg
      v-if="loading"
      class="animate-spin w-4 h-4"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
    <slot />
  </button>
</template>
