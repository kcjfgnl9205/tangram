<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { clearRankings, deleteRanking, fetchRankings } from '@/entities/sequence/api/sequence.api'
import { useConfirm } from '@/shared/modal'
import type { SequenceRanking } from '@/shared/types/types'

/** 판은 서비스 코드와 DB CHECK 에 고정된 세 가지다 — 여기서 늘리거나 바꿀 수 없다 */
const BOARDS = [
  { id: 'easy', label: '쉬움', tiles: 4 },
  { id: 'normal', label: '보통', tiles: 6 },
  { id: 'hard', label: '어려움', tiles: 9 },
] as const
type Board = (typeof BOARDS)[number]

const confirm = useConfirm()

const rankings = ref<SequenceRanking[]>([])
const isLoading = ref(true)
const error = ref<string | null>(null)

const groups = computed(() =>
  BOARDS.map((board) => ({
    board,
    rows: rankings.value.filter((row) => row.board === board.id),
  })),
)

const formatElapsed = (ms: number) => {
  const sec = ms / 1000
  const minutes = Math.floor(sec / 60)
  return minutes > 0
    ? `${minutes}분 ${(sec % 60).toFixed(1).padStart(4, '0')}초`
    : `${sec.toFixed(1)}초`
}

async function load() {
  const result = await fetchRankings()
  error.value = result.error ?? null
  if (!result.error) rankings.value = result.rankings
  isLoading.value = false
}
onMounted(load)

async function remove(row: SequenceRanking) {
  const ok = await confirm({
    title: '기록을 삭제할까요?',
    description: `'${row.nickname}' 의 ${row.steps}단계 기록이 지워집니다.`,
    confirmText: '삭제',
    variant: 'danger',
  })
  if (!ok) return
  const result = await deleteRanking(row.id)
  if (result.error) error.value = result.error
  else await load()
}

async function clearAll(board: Board) {
  const ok = await confirm({
    title: `'${board.label}' 랭킹을 모두 삭제할까요?`,
    description: '이 판의 기록이 전부 지워집니다. 되돌릴 수 없습니다.',
    confirmText: '모두 삭제',
    variant: 'danger',
  })
  if (!ok) return
  const result = await clearRankings(board.id)
  if (result.error) error.value = result.error
  else await load()
}
</script>

<template>
  <div class="p-6">
    <h1 class="text-heading-lg text-ink">순서 기억 관리</h1>
    <p class="mt-1 text-sm text-ink-3">
      판별 랭킹을 관리합니다. 상위 10위까지만 보관되고, 11위 이하는 새 기록이 등록될 때 자동으로
      삭제됩니다.
    </p>

    <div
      v-if="error"
      class="mt-4 rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <p v-if="isLoading" class="py-16 text-center text-ink-3">불러오는 중…</p>

    <div v-else class="mt-6 space-y-6">
      <section
        v-for="{ board, rows } in groups"
        :key="board.id"
        class="rounded-card border border-line bg-white p-5"
        :aria-labelledby="`sequence-${board.id}`"
      >
        <div class="mb-3 flex items-center gap-3">
          <h2 :id="`sequence-${board.id}`" class="text-base font-semibold text-ink">
            {{ board.label }}
          </h2>
          <p class="flex-1 text-xs text-ink-3">
            버튼 {{ board.tiles }}개 · 기록 {{ rows.length }}건
          </p>
          <button
            type="button"
            class="btn-danger btn-small disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="rows.length === 0"
            @click="clearAll(board)"
          >
            전체 삭제
          </button>
        </div>

        <p v-if="rows.length === 0" class="py-8 text-center text-sm text-ink-3">
          등록된 기록이 없습니다.
        </p>
        <table v-else class="w-full table-fixed border-collapse">
          <thead>
            <tr class="border-b border-line bg-surface-sub">
              <th scope="col" class="table-header w-16">순위</th>
              <th scope="col" class="table-header">닉네임</th>
              <th scope="col" class="table-header">단계</th>
              <th scope="col" class="table-header">시간</th>
              <th scope="col" class="table-header">등록일</th>
              <th scope="col" class="table-header w-24">관리</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in rows" :key="row.id" class="border-b border-line">
              <td class="table-cell tabular-nums">{{ i + 1 }}</td>
              <td class="table-cell font-medium">{{ row.nickname }}</td>
              <td class="table-cell tabular-nums">{{ row.steps }}단계</td>
              <td class="table-cell tabular-nums">{{ formatElapsed(row.elapsed_ms) }}</td>
              <td class="table-cell text-xs text-ink-3">
                {{ new Date(row.created_at).toLocaleDateString('ko-KR') }}
              </td>
              <td class="table-cell">
                <button type="button" class="btn-danger btn-small" @click="remove(row)">
                  삭제
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  </div>
</template>
