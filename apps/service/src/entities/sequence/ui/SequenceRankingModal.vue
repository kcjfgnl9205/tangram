<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { fetchSequenceRankings, type SequenceBoardId, type SequenceRanking } from '../api/sequence'
import SequenceRankingList from './SequenceRankingList.vue'
import { Button, Loading, ModalHeader } from '@/shared/ui'

interface Props {
  board: SequenceBoardId
  /** 머리줄에 붙는 판 이름 (예: 쉬움 2 × 2) */
  label: string
}
const props = defineProps<Props>()
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()

const rankings = ref<SequenceRanking[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    rankings.value = await fetchSequenceRankings(props.board)
  } catch (e) {
    console.error(e)
    rankings.value = []
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div
    class="flex max-h-[85dvh] w-[min(92vw,440px)] flex-col overflow-hidden rounded-panel bg-white shadow-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="sequence-ranking-modal-title"
  >
    <ModalHeader
      :title="t('sequence.ranking.title')"
      title-id="sequence-ranking-modal-title"
      @close="emit('close')"
    >
      <span class="text-body-sm text-ink-3 tabular-nums">{{ label }}</span>
    </ModalHeader>

    <div class="min-h-0 flex-1 overflow-y-auto px-5 py-3">
      <div v-if="loading" class="py-10"><Loading /></div>
      <SequenceRankingList v-else :rankings="rankings" />
    </div>

    <div class="border-t border-line px-5 py-4">
      <Button variant="btn-default" block class="h-10" @click="emit('close')">
        {{ t('sequence.result.close') }}
      </Button>
    </div>
  </div>
</template>
