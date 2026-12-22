<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  DIFFICULTY_LABEL,
  deleteRanking,
  fetchPuzzle,
  fetchRankings,
  type SudokuPuzzleDetail,
  type SudokuRankingRow,
} from '@/entities/sudoku'

/**
 * 그날 그 단계의 문제 한 판과, 그 문제로 올라온 기록.
 *
 * 랭킹은 **문제 하나마다** 따로 센다(`puzzle_id`). 그래서 날짜 · 단계를 다시
 * 고르게 하지 않고, 생성 현황 표의 그 칸에서 바로 연다.
 */
interface Props {
  puzzleId: number
}
const props = defineProps<Props>()
const emit = defineEmits<{ close: [] }>()

const puzzle = ref<SudokuPuzzleDetail | null>(null)
const rankings = ref<SudokuRankingRow[]>([])
const isLoading = ref(true)
const error = ref<string | null>(null)
/** 정답 겹쳐 보기 — 생성기가 이상한 판을 뱉었는지 확인할 때만 쓴다 */
const showSolution = ref(false)

onMounted(async () => {
  const [p, r] = await Promise.all([fetchPuzzle(props.puzzleId), fetchRankings(props.puzzleId)])
  error.value = p.error ?? r.error ?? null
  puzzle.value = p.puzzle
  rankings.value = r.rankings
  isLoading.value = false
})

/** 한 칸씩 — 주어진 칸인지, 무엇이 들어가는지 */
const cells = computed(() => {
  const p = puzzle.value
  if (!p) return []
  return Array.from(p.givens, (ch, i) => ({
    given: ch !== '.',
    value: ch === '.' ? (showSolution.value ? (p.solution[i] ?? '') : '') : ch,
  }))
})

/** 박스 경계에만 굵은 선 — 어디까지가 한 묶음인지 보이지 않으면 판을 읽을 수 없다 */
const borderOf = (index: number) => {
  const p = puzzle.value
  if (!p) return ''
  const row = Math.floor(index / p.size)
  const col = index % p.size
  return [
    col % p.boxCols === p.boxCols - 1 && col !== p.size - 1 ? 'border-r-2 border-r-gray-500' : '',
    row % p.boxRows === p.boxRows - 1 && row !== p.size - 1 ? 'border-b-2 border-b-gray-500' : '',
  ].join(' ')
}

const title = computed(() => {
  const p = puzzle.value
  if (!p) return '문제'
  return `${p.puzzleDate ?? '연습'} · ${p.size}×${p.size} ${DIFFICULTY_LABEL[p.difficulty]}`
})

const givenCount = computed(
  () => puzzle.value?.givens.split('').filter((c) => c !== '.').length ?? 0,
)

/**
 * 등록 시각 — '12-22 19:04'.
 *
 * `created_at` 은 UTC 라 그대로 자르면 아홉 시간 어긋난다. 서버가 하루를 가르는
 * 기준(한국 자정)과 같은 시간대로 맞춰야 '어제 기록' 이 어제로 보인다.
 */
const WHEN = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const formatWhen = (iso: string) => {
  const part = (type: string) =>
    WHEN.formatToParts(new Date(iso)).find((p) => p.type === type)?.value ?? ''
  return `${part('month')}-${part('day')} ${part('hour')}:${part('minute')}`
}

const formatElapsed = (ms: number) => {
  const total = Math.floor(ms / 1000)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

async function remove(row: SudokuRankingRow) {
  if (!confirm(`'${row.nickname}' 기록을 삭제하시겠습니까?`)) return
  const result = await deleteRanking(row.id)
  if (result.error) {
    error.value = result.error
    return
  }
  const again = await fetchRankings(props.puzzleId)
  rankings.value = again.rankings
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    @click.self="emit('close')"
  >
    <div
      class="flex max-h-[92vh] w-full max-w-6xl flex-col rounded-xl bg-white shadow-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sudoku-puzzle-title"
    >
      <div class="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
        <h3 id="sudoku-puzzle-title" class="text-base font-semibold text-gray-900">{{ title }}</h3>
        <button type="button" class="text-sm text-gray-500" @click="emit('close')">닫기</button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <div
          v-if="error"
          class="mb-3 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          role="alert"
        >
          {{ error }}
        </div>

        <p v-if="isLoading" class="py-12 text-center text-gray-500">불러오는 중…</p>

        <p v-else-if="!puzzle" class="py-12 text-center text-gray-500">문제를 찾을 수 없습니다.</p>

        <div v-else class="flex flex-wrap gap-6">
          <!-- 문제 -->
          <section class="shrink-0">
            <div class="mb-2 flex items-center justify-between gap-3">
              <h4 class="text-sm font-semibold text-gray-700">
                문제 #{{ puzzle.puzzleId }}
                <span class="font-normal text-gray-500">· 주어진 칸 {{ givenCount }}개</span>
              </h4>
              <label class="flex cursor-pointer items-center gap-1.5 text-xs text-gray-600">
                <input v-model="showSolution" type="checkbox" class="h-3.5 w-3.5" />
                정답 보기
              </label>
            </div>
            <div
              class="grid w-fit border-2 border-gray-500"
              :style="{ gridTemplateColumns: `repeat(${puzzle.size}, 2.75rem)` }"
            >
              <span
                v-for="(cell, i) in cells"
                :key="i"
                class="grid h-11 w-11 place-items-center border-r border-b border-gray-200 text-base tabular-nums last:border-r-0"
                :class="[borderOf(i), cell.given ? 'font-semibold text-gray-900' : 'text-blue-500']"
              >
                {{ cell.value }}
              </span>
            </div>
            <p class="mt-2 text-xs text-gray-400">
              사용자 화면에서는 {{ puzzle.symbolSet === 'shape' ? '도형' : '숫자' }}으로 나옵니다.
            </p>
          </section>

          <!-- 랭킹 -->
          <section class="min-w-0 flex-1">
            <h4 class="mb-2 text-sm font-semibold text-gray-700">
              이 문제의 기록
              <span class="font-normal text-gray-500">{{ rankings.length }}건</span>
            </h4>
            <p v-if="rankings.length === 0" class="py-10 text-center text-sm text-gray-400">
              아직 등록된 기록이 없습니다.
            </p>
            <!--
              순위표는 좁고 촘촘한 편이 읽기 쉽다 — 공용 table-cell(px-4 py-3)은
              이 폭에서 줄 사이가 너무 벌어져 눈이 가로로 흩어진다.
            -->
            <div v-else class="overflow-hidden rounded-lg border border-gray-200">
              <table class="w-full border-collapse text-sm">
                <thead>
                  <tr class="bg-gray-50 text-xs text-gray-500">
                    <th scope="col" class="w-10 px-2 py-2 text-center font-medium">#</th>
                    <th scope="col" class="px-2 py-2 text-left font-medium">닉네임</th>
                    <th scope="col" class="w-20 px-2 py-2 text-right font-medium">시간</th>
                    <th scope="col" class="w-28 px-2 py-2 text-right font-medium">등록</th>
                    <th scope="col" class="w-12 px-2 py-2"><span class="sr-only">관리</span></th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(row, i) in rankings"
                    :key="row.id"
                    class="border-t border-gray-100 transition-colors hover:bg-gray-50"
                  >
                    <td class="px-2 py-1.5 text-center tabular-nums">
                      <span
                        v-if="i < 3"
                        class="inline-grid h-5 w-5 place-items-center rounded-full text-xs font-bold text-white"
                        :class="['bg-amber-400', 'bg-gray-400', 'bg-amber-700'][i]"
                      >
                        {{ i + 1 }}
                      </span>
                      <span v-else class="text-gray-400">{{ i + 1 }}</span>
                    </td>
                    <td class="truncate px-2 py-1.5 font-medium text-gray-900">
                      {{ row.nickname }}
                    </td>
                    <td class="px-2 py-1.5 text-right tabular-nums">
                      {{ formatElapsed(row.elapsed_ms) }}
                    </td>
                    <td
                      class="px-2 py-1.5 text-right text-xs whitespace-nowrap text-gray-400 tabular-nums"
                    >
                      {{ formatWhen(row.created_at) }}
                    </td>
                    <td class="px-2 py-1.5 text-right">
                      <button
                        type="button"
                        class="cursor-pointer text-xs text-gray-400 transition-colors hover:text-red-600"
                        :aria-label="`${row.nickname} 기록 삭제`"
                        @click="remove(row)"
                      >
                        삭제
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>
