<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouteNames } from '@/app/router/router-name'
import { Button, ModalHeader } from '@/shared/ui'

const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()

const STEP_KEYS = ['step1', 'step2', 'step3', 'step4'] as const
</script>

<template>
  <div
    class="max-h-[85dvh] w-[min(92vw,420px)] overflow-y-auto rounded-panel bg-white shadow-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="sequence-info-title"
  >
    <ModalHeader
      :title="t('sequence.info.title')"
      title-id="sequence-info-title"
      @close="emit('close')"
    />

    <div class="px-5 py-4">
      <p class="text-body-sm text-ink-2">{{ t('sequence.info.summary') }}</p>
      <ol class="mt-4 flex flex-col gap-3">
        <li v-for="(key, i) in STEP_KEYS" :key="key" class="flex gap-3">
          <span
            class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-body-xs font-semibold text-primary tabular-nums"
          >
            {{ i + 1 }}
          </span>
          <span class="text-body-sm text-ink">{{ t(`sequence.info.${key}`) }}</span>
        </li>
      </ol>
    </div>

    <div class="border-t border-line px-5 py-4">
      <!-- 설명만으로 부족한 사람을 위한 출구 — 규칙·역사·요령을 모아 둔 쪽으로 보낸다 -->
      <RouterLink
        :to="{ name: RouteNames.GUIDE_SEQUENCE }"
        class="mb-3 block rounded-control py-1 text-center text-body-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        @click="emit('close')"
      >
        {{ t('guide.sequence.more') }} &rsaquo;
      </RouterLink>
      <Button variant="btn-default" block class="h-10" @click="emit('close')">
        {{ t('sequence.result.close') }}
      </Button>
    </div>
  </div>
</template>
