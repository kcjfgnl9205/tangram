<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { clearRankings, deleteRanking, fetchRankings } from '@/entities/memory/api/memory.api'
import { formatElapsed } from '@/entities/memory/lib'
import type { MemoryLevel, MemoryRanking } from '@/shared/types/types'
import { useConfirm } from '@/shared/modal'

/** 판 하나의 랭킹 — 판 목록을 떠나지 않고 그 자리에서 연다 */
interface Props {
  level: MemoryLevel
}
const props = defineProps<Props>()
const emit = defineEmits<{ close: [] }>()

const confirm = useConfirm()

const rankings = ref<MemoryRanking[]>([])
const isLoading = ref(true)
const error = ref<string | null>(null)

async function loadRankings() {
  isLoading.value = true
  const result = await fetchRankings(props.level.id)
  error.value = result.error ?? null
  rankings.value = result.rankings
  isLoading.value = false
}

onMounted(loadRankings)

async function remove(row: MemoryRanking) {
  const ok = await confirm({
    title: '기록을 삭제할까요?',
    description: `'${row.nickname}' 의 기록이 지워집니다.`,
    confirmText: '삭제',
    variant: 'danger',
  })
  if (!ok) return
  const result = await deleteRanking(row.id)
  if (result.error) {
    error.value = result.error
    return
  }
  await loadRankings()
}

async function clearAll() {
  const ok = await confirm({
    title: `${props.level.row_count}×${props.level.col_count} 랭킹을 모두 삭제할까요?`,
    description: '이 판 크기의 기록이 전부 지워집니다. 되돌릴 수 없습니다.',
    confirmText: '모두 삭제',
    variant: 'danger',
  })
  if (!ok) return
  const result = await clearRankings(props.level.id)
  if (result.error) {
    error.value = result.error
    return
  }
  await loadRankings()
}
</script>

<template>
  <div
    class="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-panel bg-white shadow-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="memory-ranking-title"
  >
    <div class="flex items-center gap-3 border-b border-line px-5 py-4">
      <h3 id="memory-ranking-title" class="flex-1 text-base font-semibold text-ink tabular-nums">
        {{ level.row_count }} × {{ level.col_count }} 랭킹
      </h3>
      <button
        type="button"
        class="btn-danger btn-small disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="rankings.length === 0"
        @click="clearAll"
      >
        전체 삭제
      </button>
      <button type="button" class="text-sm text-ink-3" @click="emit('close')">닫기</button>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
      <div
        v-if="error"
        class="mb-3 rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        role="alert"
      >
        {{ error }}
      </div>

      <p v-if="isLoading" class="py-12 text-center text-ink-3">불러오는 중…</p>
      <p v-else-if="rankings.length === 0" class="py-12 text-center text-ink-3">
        등록된 기록이 없습니다.
      </p>

      <table v-else class="w-full border-collapse">
        <thead>
          <tr class="border-b border-line bg-surface-sub">
            <th scope="col" class="table-header w-16">순위</th>
            <th scope="col" class="table-header text-left">닉네임</th>
            <th scope="col" class="table-header">시간</th>
            <th scope="col" class="table-header">시도</th>
            <th scope="col" class="table-header">등록일</th>
            <th scope="col" class="table-header w-24">관리</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in rankings" :key="row.id" class="border-b border-line">
            <td class="table-cell text-center tabular-nums">{{ i + 1 }}</td>
            <td class="table-cell font-medium">{{ row.nickname }}</td>
            <td class="table-cell text-center tabular-nums">{{ formatElapsed(row.elapsed_ms) }}</td>
            <td class="table-cell text-center tabular-nums">{{ row.moves }}</td>
            <td class="table-cell text-center text-xs text-ink-3">
              {{ new Date(row.created_at).toLocaleDateString('ko-KR') }}
            </td>
            <td class="table-cell text-center">
              <button type="button" class="btn-danger btn-small" @click="remove(row)">삭제</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="border-t border-line px-5 py-3 text-xs text-ink-3">
      상위 10위까지만 보관됩니다. 11위 이하는 새 기록이 등록될 때 자동으로 삭제됩니다.
    </p>
  </div>
</template>
