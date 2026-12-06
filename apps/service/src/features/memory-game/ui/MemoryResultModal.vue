<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  fetchMemoryRankings,
  formatElapsed,
  MemoryRankingList,
  type MemoryFinishResult,
} from '@/entities/memory'
import { Button, Input } from '@/shared/ui'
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
    class="bg-gradient-to-b from-amber-50 to-white rounded-3xl shadow-2xl w-[min(90vw,420px)] max-h-[90dvh] overflow-y-auto"
    role="dialog"
    aria-modal="true"
    aria-labelledby="memory-result-title"
  >
    <div class="px-6 pt-8 pb-5">
      <p class="text-center text-display-md" aria-hidden="true">🎉</p>
      <h2 id="memory-result-title" class="mt-1 text-heading-lg font-extrabold text-neutral-800 text-center">
        {{ t('memory.result.title') }}
      </h2>

      <div class="mt-5 grid grid-cols-2 gap-3 text-center">
        <div class="rounded-2xl bg-white border-2 border-amber-100 py-4">
          <p class="text-body-sm text-neutral-500 mb-1"><span aria-hidden="true">⏱</span> {{ t('memory.stat.time') }}</p>
          <p class="text-heading-md font-bold text-neutral-800 tabular-nums">
            {{ t('memory.seconds', { value: formatElapsed(result.elapsedMs) }) }}
          </p>
        </div>
        <div class="rounded-2xl bg-white border-2 border-amber-100 py-4">
          <p class="text-body-sm text-neutral-500 mb-1"><span aria-hidden="true">👆</span> {{ t('memory.stat.moves') }}</p>
          <p class="text-heading-md font-bold text-neutral-800 tabular-nums">{{ moves }}</p>
        </div>
      </div>

      <form v-if="canRegister" class="mt-5 space-y-3" @submit.prevent="handleSubmit">
        <p class="text-center text-body-lg font-extrabold text-orange-600" role="status">
          <span aria-hidden="true">🏅</span> {{ t('memory.result.ranked', { rank: result.rank }) }}
        </p>
        <Input
          v-model="nickname"
          :label="t('memory.result.nickname')"
          :maxlength="NICKNAME_MAX"
          :error="error"
          :disabled="submitting"
          autocomplete="nickname"
          autofocus
        />
        <Button type="submit" variant="btn-blue" class="w-full min-h-12 text-body-lg font-bold" :is-loading="submitting">
          {{ t('memory.result.register') }}
        </Button>
      </form>

      <template v-else-if="rank !== null">
        <p class="mt-5 text-center text-body-lg font-extrabold text-orange-600" role="status">
          <span aria-hidden="true">🏅</span> {{ t('memory.result.registered', { rank }) }}
        </p>
        <div class="mt-3">
          <MemoryRankingList :rankings="rankings" :highlight-rank="rank" />
        </div>
      </template>

      <p v-else class="mt-5 text-center text-body-sm text-neutral-500">
        {{ t('memory.result.notRanked') }}
      </p>
    </div>

    <div class="flex gap-2 px-5 pb-3">
      <Button variant="btn-default" class="flex-1 min-h-12 text-body-md font-bold" @click="handleExit">
        {{ t('memory.result.levels') }}
      </Button>
      <Button variant="btn-blue" class="flex-1 min-h-12 text-body-md font-bold" @click="handleRetry">
        {{ t('memory.result.retry') }}
      </Button>
    </div>
    <div class="px-5 pb-5 text-center">
      <button
        type="button"
        class="text-body-sm text-neutral-500 underline hover:text-neutral-700"
        @click="emit('close')"
      >
        {{ t('memory.result.close') }}
      </button>
    </div>
  </div>
</template>
