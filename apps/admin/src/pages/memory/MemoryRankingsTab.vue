<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import {
  clearRankings,
  deleteRanking,
  fetchLevels,
  fetchRankings,
} from '@/entities/memory/api/memory.api'
import { formatElapsed } from '@/entities/memory/lib'
import type { MemoryLevel, MemoryRanking } from '@/shared/types/types'
import { useConfirm } from '@/shared/modal'

const confirm = useConfirm()

const levels = ref<MemoryLevel[]>([])
const levelId = ref<number | null>(null)
const rankings = ref<MemoryRanking[]>([])
const isLoading = ref(false)
const error = ref<string | null>(null)

async function loadRankings() {
  if (levelId.value === null) return
  isLoading.value = true
  const result = await fetchRankings(levelId.value)
  error.value = result.error ?? null
  rankings.value = result.rankings
  isLoading.value = false
}

onMounted(async () => {
  const result = await fetchLevels()
  if (result.error) error.value = result.error
  levels.value = result.levels
  levelId.value = result.levels[0]?.id ?? null
})

watch(levelId, loadRankings)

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
  if (levelId.value === null) return
  const ok = await confirm({
    title: '랭킹을 모두 삭제할까요?',
    description: '이 판 크기의 기록이 전부 지워집니다. 되돌릴 수 없습니다.',
    confirmText: '모두 삭제',
    variant: 'danger',
  })
  if (!ok) return
  const result = await clearRankings(levelId.value)
  if (result.error) {
    error.value = result.error
    return
  }
  await loadRankings()
}
</script>

<template>
  <div class="space-y-4">
    <p class="text-sm text-gray-500">
      판 크기별 상위 10위까지만 보관됩니다. 11위 이하는 새 기록이 등록될 때 자동으로 삭제됩니다.
    </p>

    <div
      v-if="error"
      class="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm"
      role="alert"
    >
      {{ error }}
    </div>

    <p v-if="levels.length === 0" class="py-16 text-center text-gray-500">
      먼저 '판 크기' 탭에서 판 크기를 등록하세요.
    </p>

    <template v-else>
      <div class="flex items-end justify-between gap-2 flex-wrap">
        <div>
          <label for="memory-rank-level" class="block text-sm font-medium text-gray-700 mb-1">
            판 크기
          </label>
          <select id="memory-rank-level" v-model.number="levelId" class="input-base">
            <option v-for="l in levels" :key="l.id" :value="l.id">
              {{ l.row_count }} × {{ l.col_count }}
            </option>
          </select>
        </div>
        <button
          type="button"
          class="btn-danger text-sm"
          :disabled="rankings.length === 0"
          @click="clearAll"
        >
          이 판 크기 랭킹 전체 삭제
        </button>
      </div>

      <p v-if="isLoading" class="py-16 text-center text-gray-500">불러오는 중…</p>
      <p v-else-if="rankings.length === 0" class="py-16 text-center text-gray-500">
        등록된 기록이 없습니다.
      </p>

      <table v-else class="w-full border-collapse">
        <thead>
          <tr class="border-b border-gray-200 bg-gray-50">
            <th scope="col" class="table-header w-16">순위</th>
            <th scope="col" class="table-header text-left">닉네임</th>
            <th scope="col" class="table-header">시간</th>
            <th scope="col" class="table-header">시도</th>
            <th scope="col" class="table-header">등록일</th>
            <th scope="col" class="table-header w-24">관리</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in rankings" :key="row.id" class="border-b border-gray-200">
            <td class="table-cell text-center tabular-nums">{{ i + 1 }}</td>
            <td class="table-cell font-medium">{{ row.nickname }}</td>
            <td class="table-cell text-center tabular-nums">{{ formatElapsed(row.elapsed_ms) }}</td>
            <td class="table-cell text-center tabular-nums">{{ row.moves }}</td>
            <td class="table-cell text-center text-xs text-gray-500">
              {{ new Date(row.created_at).toLocaleDateString('ko-KR') }}
            </td>
            <td class="table-cell text-center">
              <button class="btn-danger text-xs py-2" @click="remove(row)">삭제</button>
            </td>
          </tr>
        </tbody>
      </table>
    </template>
  </div>
</template>
