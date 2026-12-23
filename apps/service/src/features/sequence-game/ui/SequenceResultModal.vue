<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  fetchSequenceRankings,
  formatSequenceElapsed,
  SequenceRankingList,
  type SequenceBoardId,
  type SequenceFinishResult,
  type SequenceRanking,
} from '@/entities/sequence'
import { Button, Icon } from '@/shared/ui'

interface Props {
  result: SequenceFinishResult
  steps: number
  board: SequenceBoardId
  /** 닉네임으로 등록하고 순위를 돌려준다. 실패하면 throw */
  submit: (nickname: string) => Promise<number>
  onRetry: () => void
}
const props = defineProps<Props>()
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()

const NICKNAME_MIN = 2
const NICKNAME_MAX = 10

const nickname = ref('')
const submitting = ref(false)
const error = ref('')
const rank = ref<number | null>(null)
const rankings = ref<SequenceRanking[]>([])

const canRegister = computed(() => props.result.rank !== null && rank.value === null)

async function handleSubmit() {
  const name = nickname.value.trim()
  if (name.length < NICKNAME_MIN || name.length > NICKNAME_MAX) {
    error.value = t('sequence.result.nicknameRule', { min: NICKNAME_MIN, max: NICKNAME_MAX })
    return
  }
  error.value = ''
  submitting.value = true
  try {
    rank.value = await props.submit(name)
    rankings.value = await fetchSequenceRankings(props.board).catch(() => [])
  } catch (e) {
    console.error(e)
    error.value = t('sequence.result.submitFail')
  } finally {
    submitting.value = false
  }
}

const handleRetry = () => {
  props.onRetry()
  emit('close')
}
</script>

<template>
  <div
    class="max-h-[90dvh] w-[min(92vw,420px)] overflow-y-auto rounded-panel bg-white shadow-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="sequence-result-title"
  >
    <div class="relative px-6 pt-7 pb-5">
      <button
        type="button"
        class="absolute top-4 right-4 grid h-8 w-8 cursor-pointer place-items-center rounded-control text-ink-3 transition-colors hover:bg-surface-sub hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :aria-label="t('common.close')"
        @click="emit('close')"
      >
        <Icon icon="close-icon" class="h-4 w-4" />
      </button>

      <h2 id="sequence-result-title" class="text-center text-heading-md font-semibold text-ink">
        {{ t('sequence.result.title') }}
      </h2>

      <div class="mt-5 grid grid-cols-2 gap-3 text-center">
        <div class="rounded-card border border-line bg-surface-sub py-4">
          <p class="mb-1 text-body-sm text-ink-3">{{ t('sequence.ranking.steps') }}</p>
          <p class="text-heading-sm font-semibold text-ink tabular-nums">{{ steps }}</p>
        </div>
        <div class="rounded-card border border-line bg-surface-sub py-4">
          <p class="mb-1 text-body-sm text-ink-3">{{ t('sequence.ranking.time') }}</p>
          <p class="text-heading-sm font-semibold text-ink tabular-nums">
            {{ t('sequence.seconds', { value: formatSequenceElapsed(result.elapsedMs) }) }}
          </p>
        </div>
      </div>

      <form v-if="canRegister" class="mt-6 space-y-3" @submit.prevent="handleSubmit">
        <p class="text-center text-body-md font-semibold text-ink" role="status">
          {{ t('sequence.result.ranked', { rank: result.rank }) }}
        </p>
        <div>
          <label for="sequence-nickname" class="mb-1.5 block text-body-sm font-medium text-ink-3">
            {{ t('sequence.result.nickname') }}
          </label>
          <input
            id="sequence-nickname"
            v-model="nickname"
            type="text"
            :maxlength="NICKNAME_MAX"
            class="h-10 w-full rounded-control border border-line-strong bg-white px-3 text-body-md text-ink outline-none transition-colors focus:border-primary disabled:bg-surface-muted disabled:text-ink-3"
            :disabled="submitting"
            :aria-invalid="error ? 'true' : undefined"
            :aria-describedby="error ? 'sequence-nickname-error' : undefined"
            autocomplete="nickname"
            autofocus
          />
          <p
            v-if="error"
            id="sequence-nickname-error"
            class="mt-1.5 text-body-sm text-danger"
            role="alert"
          >
            {{ error }}
          </p>
        </div>
        <Button
          type="submit"
          variant="btn-blue"
          block
          class="h-11"
          :disabled="submitting"
          :is-loading="submitting"
        >
          {{ t('sequence.result.register') }}
        </Button>
      </form>

      <template v-else-if="rank !== null">
        <p class="mt-6 text-center text-body-md font-semibold text-ink" role="status">
          {{ t('sequence.result.registered', { rank }) }}
        </p>
        <div class="mt-3">
          <SequenceRankingList :rankings="rankings" :highlight-rank="rank" />
        </div>
      </template>
    </div>

    <div class="flex gap-2 border-t border-line px-5 py-4">
      <Button variant="btn-default" block class="h-10" @click="emit('close')">
        {{ t('sequence.result.close') }}
      </Button>
      <Button variant="btn-blue" block class="h-10" @click="handleRetry">
        {{ t('sequence.result.retry') }}
      </Button>
    </div>
  </div>
</template>
