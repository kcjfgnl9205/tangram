<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  fetchMemoryRankings,
  formatElapsed,
  MemoryRankingList,
  type MemoryFinishResult,
} from '@/entities/memory'
import { kid } from '../lib/kidStyle'
import type { MemoryRanking } from '@/shared/types'

interface Props {
  result: MemoryFinishResult
  moves: number
  levelId: number
  /** 이미 등록했다면 그 순위(다시 열었을 때) */
  registeredRank: number | null
  /** 닉네임으로 등록하고 순위를 돌려준다. 실패하면 throw */
  submit: (nickname: string) => Promise<number>
  onRetry: () => void
  onExit: () => void
}
const props = defineProps<Props>()
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()

const NICKNAME_MIN = 2
const NICKNAME_MAX = 10

const nickname = ref('')
const submitting = ref(false)
const error = ref('')
const rank = ref<number | null>(props.registeredRank)
const rankings = ref<MemoryRanking[]>([])

const canRegister = computed(() => props.result.rank !== null && rank.value === null)

async function loadRankings() {
  try {
    rankings.value = await fetchMemoryRankings(props.levelId)
  } catch (e) {
    console.error(e)
  }
}
onMounted(() => {
  if (rank.value !== null) void loadRankings()
})

async function handleSubmit() {
  const name = nickname.value.trim()
  if (name.length < NICKNAME_MIN || name.length > NICKNAME_MAX) {
    error.value = t('memory.result.nicknameRule', { min: NICKNAME_MIN, max: NICKNAME_MAX })
    return
  }
  error.value = ''
  submitting.value = true
  try {
    rank.value = await props.submit(name)
    await loadRankings()
  } catch (e) {
    console.error(e)
    error.value = t('memory.result.submitFail')
  } finally {
    submitting.value = false
  }
}

const handleRetry = () => {
  props.onRetry()
  emit('close')
}
const handleExit = () => {
  props.onExit()
  emit('close')
}
</script>

<template>
  <div
    :class="[kid.panel, 'w-[min(90vw,420px)] max-h-[90dvh] overflow-y-auto shadow-[0_8px_0_var(--color-ink)]']"
    role="dialog"
    aria-modal="true"
    aria-labelledby="memory-result-title"
  >
    <div class="px-6 pt-8 pb-5">
      <h2
        id="memory-result-title"
        class="text-heading-lg font-extrabold text-ink text-center"
      >
        {{ t('memory.result.title') }}
      </h2>

      <div class="mt-5 grid grid-cols-2 gap-3 text-center">
        <div class="rounded-2xl border-2 border-ink bg-sky-200 py-4">
          <p class="text-body-sm font-bold text-ink mb-1">{{ t('memory.stat.time') }}</p>
          <p class="text-heading-md font-extrabold text-ink tabular-nums">
            {{ t('memory.seconds', { value: formatElapsed(result.elapsedMs) }) }}
          </p>
        </div>
        <div class="rounded-2xl border-2 border-ink bg-tan-3/50 py-4">
          <p class="text-body-sm font-bold text-ink mb-1">{{ t('memory.stat.moves') }}</p>
          <p class="text-heading-md font-extrabold text-ink tabular-nums">{{ moves }}</p>
        </div>
      </div>

      <form v-if="canRegister" class="mt-6 space-y-3" @submit.prevent="handleSubmit">
        <p class="text-center text-body-lg font-extrabold text-ink" role="status">
          {{ t('memory.result.ranked', { rank: result.rank }) }}
        </p>
        <div>
          <label for="memory-nickname" class="block mb-1.5 text-body-md font-bold text-ink">
            {{ t('memory.result.nickname') }}
          </label>
          <input
            id="memory-nickname"
            v-model="nickname"
            type="text"
            :maxlength="NICKNAME_MAX"
            :class="kid.input"
            :disabled="submitting"
            :aria-invalid="error ? 'true' : undefined"
            :aria-describedby="error ? 'memory-nickname-error' : undefined"
            autocomplete="nickname"
            autofocus
          />
          <p
            v-if="error"
            id="memory-nickname-error"
            class="mt-1.5 text-body-sm font-bold text-danger"
            role="alert"
          >
            {{ error }}
          </p>
        </div>
        <button
          type="submit"
          :class="[kid.btn, kid.btnPrimary, 'w-full']"
          :disabled="submitting"
        >
          {{ t('memory.result.register') }}
        </button>
      </form>

      <template v-else-if="rank !== null">
        <p class="mt-6 text-center text-body-lg font-extrabold text-ink" role="status">
          {{ t('memory.result.registered', { rank }) }}
        </p>
        <div class="mt-3">
          <MemoryRankingList :rankings="rankings" :highlight-rank="rank" />
        </div>
      </template>

      <p v-else class="mt-6 text-center text-body-md text-ink-2">
        {{ t('memory.result.notRanked') }}
      </p>
    </div>

    <div class="flex gap-3 px-5 pb-3">
      <button type="button" :class="[kid.btn, kid.btnSecondary, 'flex-1 px-4']" @click="handleExit">
        {{ t('memory.result.levels') }}
      </button>
      <button type="button" :class="[kid.btn, kid.btnSecondary, 'flex-1 px-4']" @click="handleRetry">
        {{ t('memory.result.retry') }}
      </button>
    </div>
    <div class="px-5 pb-5 text-center">
      <button
        type="button"
        class="min-h-11 px-4 text-body-md text-ink-2 underline hover:text-ink"
        @click="emit('close')"
      >
        {{ t('memory.result.close') }}
      </button>
    </div>
  </div>
</template>
