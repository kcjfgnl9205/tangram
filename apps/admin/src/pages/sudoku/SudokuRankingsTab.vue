<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  deleteRanking,
  fetchRankings,
  DIFFICULTY_LABEL,
  fetchRecent,
  type SudokuRankingRow,
  type SudokuRecentRow,
} from '@/entities/sudoku'

/** 랭킹은 단계가 아니라 **퍼즐**에 묶인다 — 날짜를 골라야 기록이 나온다 */
const puzzles = ref<SudokuRecentRow[]>([])
const selectedId = ref<number | null>(null)
const rankings = ref<SudokuRankingRow[]>([])
const isLoading = ref(false)
const error = ref<string | null>(null)

const selected = computed(() => puzzles.value.find((p) => p.puzzle_id === selectedId.value) ?? null)

const label = (p: SudokuRecentRow) => `${p.puzzle_date} · ${p.size} × ${p.size} · ${DIFFICULTY_LABEL[p.difficulty]}`

const formatElapsed = (ms: number) => {
  const sec = ms / 1000
  const m = Math.floor(sec / 60)
  const s = (sec % 60).toFixed(1)
  return m > 0 ? `${m}:${s.padStart(4, '0')}` : s
}

async function loadPuzzles() {
  const result = await fetchRecent(30)
  error.value = result.error ?? null
  puzzles.value = result.rows
  selectedId.value = result.rows[0]?.puzzle_id ?? null
}
onMounted(loadPuzzles)

async function loadRankings(id: number | null) {
  if (id === null) {
    rankings.value = []
    return
  }
  isLoading.value = true
  const result = await fetchRankings(id)
  error.value = result.error ?? null
  rankings.value = result.rankings
  isLoading.value = false
}
watch(selectedId, loadRankings, { immediate: true })

async function remove(row: SudokuRankingRow) {
  if (!confirm(`'${row.nickname}' 의 기록을 삭제하시겠습니까?`)) return
  const result = await deleteRanking(row.id)
  if (result.error) {
    error.value = result.error
    return
  }
  await loadRankings(selectedId.value)
}
</script>

<template>
  <div class="space-y-4">
    <p class="text-sm text-gray-500">
      랭킹은 단계가 아니라 <strong>그날의 문제</strong>마다 따로 쌓입니다. 모두가 같은 문제를 풀기
      때문입니다. 자유 연습은 기록을 남기지 않고, 힌트를 쓴 판도 올라가지 않습니다. 문제당 상위
      10개만 보관됩니다.
    </p>

    <div
      v-if="error"
      class="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm"
      role="alert"
    >
      {{ error }}
    </div>

    <div>
      <label for="sudoku-puzzle" class="block text-sm font-medium text-gray-700 mb-1">문제</label>
      <select id="sudoku-puzzle" v-model.number="selectedId" class="input-base !w-64">
        <option v-for="p in puzzles" :key="p.puzzle_id" :value="p.puzzle_id">
          {{ label(p) }}
        </option>
      </select>
    </div>

    <p v-if="isLoading" class="py-16 text-center text-gray-500">불러오는 중…</p>
    <p v-else-if="!selected" class="py-16 text-center text-gray-500">
      아직 오늘의 문제가 없습니다.
    </p>
    <p v-else-if="rankings.length === 0" class="py-16 text-center text-gray-500">
      이 문제에는 아직 기록이 없습니다.
    </p>

    <table v-else class="w-full border-collapse">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50">
          <th scope="col" class="table-header w-16">순위</th>
          <th scope="col" class="table-header text-left">이름</th>
          <th scope="col" class="table-header">시간</th>
          <th scope="col" class="table-header">등록일</th>
          <th scope="col" class="table-header w-24">관리</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, i) in rankings" :key="row.id" class="border-b border-gray-200">
          <td class="table-cell text-center tabular-nums">{{ i + 1 }}</td>
          <td class="table-cell font-medium">{{ row.nickname }}</td>
          <td class="table-cell text-center tabular-nums">{{ formatElapsed(row.elapsed_ms) }}초</td>
          <td class="table-cell text-center text-sm text-gray-500 tabular-nums">
            {{ row.created_at.slice(0, 10) }}
          </td>
          <td class="table-cell text-center">
            <button
              type="button"
              class="text-sm font-medium text-red-600 hover:text-red-700"
              @click="remove(row)"
            >
              삭제
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
