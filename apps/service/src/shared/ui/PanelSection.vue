<script setup lang="ts">
/** 속성 패널의 한 묶음 — 작은 회색 라벨 + 내용. 구분선은 섹션끼리 알아서 긋는다. */
interface Props {
  label?: string
}
withDefaults(defineProps<Props>(), { label: undefined })
</script>

<template>
  <section class="border-b border-line px-5 py-4 last:border-b-0">
    <p v-if="label" class="mb-3 text-body-sm font-medium text-ink-3">{{ label }}</p>
    <slot />
  </section>
</template>
