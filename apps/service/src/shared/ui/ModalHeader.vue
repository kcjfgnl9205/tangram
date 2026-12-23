<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Icon from './Icon.vue'

/** 모달 위쪽 제목 줄 — 제목 + 닫기(×). 제목 옆에 덧붙일 건 기본 슬롯으로 넣는다. */
interface Props {
  title: string
  /** aria-labelledby 로 가리킬 id */
  titleId?: string
}
withDefaults(defineProps<Props>(), { titleId: undefined })
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()
</script>

<template>
  <div class="flex shrink-0 items-baseline gap-2 border-b border-line px-5 py-4">
    <h2 :id="titleId" class="text-body-lg font-semibold text-ink">{{ title }}</h2>
    <slot />
    <button
      type="button"
      class="ml-auto grid h-8 w-8 shrink-0 cursor-pointer place-items-center self-center rounded-control text-ink-3 transition-colors hover:bg-surface-sub hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      :aria-label="t('common.close')"
      @click="emit('close')"
    >
      <Icon icon="close-icon" class="h-4 w-4" />
    </button>
  </div>
</template>
