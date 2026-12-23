<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { fetchSudokuRankings, type SudokuDifficulty, type SudokuRanking } from '../api/sudoku'
import SudokuRankingList from './SudokuRankingList.vue'
import { Button, Loading, ModalHeader } from '@/shared/ui'

interface Props {
  puzzleId: number
  size: number
  difficulty: SudokuDifficulty
  /** 그 퍼즐이 어느 날의 문제였는지 */
  puzzleDate: string | null
}
const props = defineProps<Props>()
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()

const rankings = ref<SudokuRanking[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    rankings.value = await fetchSudokuRankings(props.puzzleId)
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
    aria-labelledby="sudoku-ranking-modal-title"
  >
    <ModalHeader
      :title="t('sudoku.ranking.title')"
      title-id="sudoku-ranking-modal-title"
      @close="emit('close')"
    >
      <span class="text-body-sm text-ink-3 tabular-nums">
        {{ size }} × {{ size }} · {{ t(`sudoku.difficulty.${difficulty}`)
        }}<template v-if="puzzleDate"> · {{ puzzleDate }}</template>
      </span>
    </ModalHeader>

    <div class="min-h-0 flex-1 overflow-y-auto px-5 py-3">
      <div v-if="loading" class="py-10"><Loading /></div>
      <SudokuRankingList v-else :rankings="rankings" />
    </div>

    <div class="border-t border-line px-5 py-4">
      <Button variant="btn-default" block class="h-10" @click="emit('close')">
        {{ t('sudoku.result.close') }}
      </Button>
    </div>
  </div>
</template>
