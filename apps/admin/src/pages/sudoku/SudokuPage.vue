<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  DIFFICULTY_LABEL,
  fetchLevels,
  fetchPool,
  fetchRange,
  generateToday,
  type SudokuDifficulty,
  type SudokuLevel,
  type SudokuPoolRow,
  type SudokuRecentRow,
} from '@/entities/sudoku'
import SudokuPuzzleModal from './SudokuPuzzleModal.vue'

/**
 * 배치가 도는 게임은 스도쿠가 처음이다. **조용히 멈춘 것을 알아차릴 데가 없으면
 * 안 된다** — 최근 며칠을 표로 깔아 빠진 날이 눈에 띄게 한다.
 *
 * 탭을 두지 않는다. 운영 거리는 '오늘 문제가 만들어졌나' 하나뿐이고, 문제와
 * 기록은 그 날짜 칸을 눌러 본다.
 */

/** 난이도는 쉬움 → 어려움 순으로 묶는다 */
const DIFFICULTIES: SudokuDifficulty[] = ['easy', 'normal', 'hard']

const levels = ref<SudokuLevel[]>([])
const recent = ref<SudokuRecentRow[]>([])
const pool = ref<SudokuPoolRow[]>([])
const isLoading = ref(false)
const running = ref(false)
const error = ref<string | null>(null)
const notice = ref<string | null>(null)
/** 펼쳐 볼 문제 — 표의 ● 를 누르면 들어온다 */
const openPuzzleId = ref<number | null>(null)

/** 'YYYY-MM-DD' — 서버와 같은 KST 기준으로 센다 */
const KST_TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

const cursor = ref(new Date(`${KST_TODAY.slice(0, 7)}-01T00:00:00`))
const year = computed(() => cursor.value.getFullYear())
const month = computed(() => cursor.value.getMonth())
const monthLabel = computed(() => `${year.value}년 ${month.value + 1}월`)

const pad = (n: number) => String(n).padStart(2, '0')
const lastDay = computed(() => new Date(year.value, month.value + 1, 0).getDate())
const firstOfMonth = computed(() => `${year.value}-${pad(month.value + 1)}-01`)
const lastOfMonth = computed(() => `${year.value}-${pad(month.value + 1)}-${pad(lastDay.value)}`)

/** 그 달의 모든 날 — 1일부터 차례대로. 달력을 읽듯 위에서 아래로 내려간다 */
const days = computed(() =>
  Array.from({ length: lastDay.value }, (_, i) => ({
    date: `${year.value}-${pad(month.value + 1)}-${pad(i + 1)}`,
    day: i + 1,
    weekday: WEEKDAYS[new Date(year.value, month.value, i + 1).getDay()] as string,
  })),
)

/** 아직 오지 않은 날은 '빠졌다' 가 아니다 — 빨간 — 로 겁주지 않는다 */
const isFuture = (date: string) => date > KST_TODAY

/**
 * 머리글을 난이도로 묶고 그 아래 크기를 늘어놓는다.
 * 비어 있는 난이도는 묶음째 빠진다 — 쓰지 않는 칸을 보여 줄 이유가 없다.
 */
const groups = computed(() =>
  DIFFICULTIES.map((difficulty) => ({
    difficulty,
    levels: levels.value.filter((l) => l.difficulty === difficulty).sort((a, b) => a.size - b.size),
  })).filter((g) => g.levels.length > 0),
)

/** 표에 깔리는 순서대로 펼친 단계 — 본문 칸이 머리글과 어긋나지 않게 한 곳에서 만든다 */
const columns = computed(() => groups.value.flatMap((g) => g.levels))

/** '날짜|단계' → 그 문제와 거기 올라온 기록 수 */
const puzzleAt = computed(() => {
  const map = new Map<string, { id: number; ranks: number }>()
  recent.value.forEach((row) =>
    map.set(`${row.puzzle_date}|${row.level_id}`, {
      id: row.puzzle_id,
      ranks: row.rank_count ?? 0,
    }),
  )
  return map
})

const cellAt = (day: string, levelId: number) => puzzleAt.value.get(`${day}|${levelId}`) ?? null

const missingToday = computed(() =>
  levels.value.filter((l) => l.is_active && !puzzleAt.value.has(`${KST_TODAY}|${l.id}`)),
)

/**
 * 이 달에 배치가 거른 칸 수.
 *
 * 그냥 '빈 칸' 을 세면 안 된다 — 게임이 생기기 전의 달은 온통 비어 있고, 숨긴
 * 단계는 애초에 만들지 않는다. **문제가 처음 생긴 날부터, 노출 중인 단계만** 센다.
 */
const missingCells = computed(() => {
  const dates = recent.value.map((r) => r.puzzle_date).sort()
  const start = dates[0]
  if (!start) return 0
  const active = columns.value.filter((l) => l.is_active)
  return days.value
    .filter((d) => !isFuture(d.date) && d.date >= start)
    .reduce(
      (sum, d) => sum + active.filter((l) => !puzzleAt.value.has(`${d.date}|${l.id}`)).length,
      0,
    )
})

const isThisMonth = computed(() => firstOfMonth.value.slice(0, 7) === KST_TODAY.slice(0, 7))

/** 주말만 색을 달리한다 — 한 달치 행에서 주 경계를 눈으로 끊어 준다 */
const weekdayClass = (weekday: string) => {
  if (weekday === '일') return 'text-red-400'
  if (weekday === '토') return 'text-blue-400'
  return 'text-gray-400'
}

const poolOf = (levelId: number) => pool.value.find((r) => r.level_id === levelId)?.total ?? 0

async function load() {
  isLoading.value = true
  const [lv, rc, pl] = await Promise.all([
    fetchLevels(),
    fetchRange(firstOfMonth.value, lastOfMonth.value),
    fetchPool(),
  ])
  error.value = lv.error ?? rc.error ?? pl.error ?? null
  levels.value = lv.levels
  recent.value = rc.rows
  pool.value = pl.rows
  isLoading.value = false
}
onMounted(load)
watch(cursor, load)

const moveMonth = (delta: number) => {
  cursor.value = new Date(year.value, month.value + delta, 1)
}

/** 오늘이 든 달로 돌아온다 — 과거를 뒤지다 길을 잃었을 때 */
const goToday = () => {
  cursor.value = new Date(`${KST_TODAY.slice(0, 7)}-01T00:00:00`)
}

async function run() {
  running.value = true
  notice.value = null
  const result = await generateToday()
  if (result.error) {
    error.value = result.error
  } else {
    notice.value =
      result.made > 0
        ? `오늘자 문제 ${result.made}개를 만들었습니다.`
        : '오늘자 문제가 이미 모두 있습니다.'
    await load()
  }
  running.value = false
}
</script>

<template>
  <div class="p-6">
    <h1 class="text-heading-lg text-gray-900">스도쿠 관리</h1>
    <p class="mt-1 text-sm text-gray-500">
      문제는 사람이 만들지 않고 매일 한국시각 자정에 단계마다 하나씩 자동으로 생성됩니다. 빠진 날은
      아래 표에 <span class="text-red-400">—</span> 로 보입니다.
      <strong>배치가 걸러도 서비스는 멈추지 않습니다</strong> — 가장 최근 날짜의 문제가 대신
      나갑니다. 지난 문제는 사라지지 않고 '자유 연습' 풀이 됩니다.
    </p>

    <div class="mt-6 space-y-4">
      <div
        v-if="error"
        class="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        role="alert"
      >
        {{ error }}
      </div>

      <div
        v-if="missingToday.length > 0"
        class="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
        role="status"
      >
        오늘자 문제가 없는 단계가 있습니다 —
        {{
          missingToday
            .map((l) => `${l.size}×${l.size} ${DIFFICULTY_LABEL[l.difficulty]}`)
            .join(', ')
        }}. 자동 생성(pg_cron)이 켜져 있는지 확인하거나, 아래 버튼으로 지금 만드세요.
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          :disabled="running"
          @click="run"
        >
          {{ running ? '만드는 중…' : '오늘자 지금 만들기' }}
        </button>
        <p v-if="notice" class="text-sm text-gray-600" role="status">{{ notice }}</p>
      </div>

      <p v-if="isLoading" class="py-16 text-center text-gray-500">불러오는 중…</p>

      <p v-else-if="columns.length === 0" class="py-16 text-center text-gray-500">
        단계가 없습니다.
      </p>

      <section v-else>
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <button type="button" class="btn-secondary btn-small" @click="moveMonth(-1)">
              ← 이전
            </button>
            <h2 class="min-w-32 text-center text-base font-semibold text-gray-900">
              {{ monthLabel }}
            </h2>
            <button type="button" class="btn-secondary btn-small" @click="moveMonth(1)">
              다음 →
            </button>
            <button
              v-if="!isThisMonth"
              type="button"
              class="btn-small ml-1 text-blue-600 hover:bg-blue-50"
              @click="goToday"
            >
              오늘로
            </button>
          </div>
          <p class="text-sm text-gray-500">
            칸을 누르면 문제와 기록을 봅니다. ● 옆 숫자는 등록된 기록 수입니다.
            <span v-if="missingCells > 0" class="ml-1 font-medium text-red-500">
              이 달에 빠진 칸 {{ missingCells }}개
            </span>
          </p>
        </div>

        <table class="w-full border-collapse">
          <thead>
            <!-- 난이도로 한 번 묶고, 그 아래에 판 크기를 늘어놓는다 -->
            <tr class="border-b border-gray-200 bg-gray-50">
              <th scope="col" rowspan="2" class="table-header text-left align-bottom">날짜</th>
              <th scope="col" rowspan="2" class="table-header w-10 align-bottom">요일</th>
              <th
                v-for="(group, gi) in groups"
                :key="group.difficulty"
                scope="colgroup"
                :colspan="group.levels.length"
                class="table-header"
                :class="gi > 0 ? 'border-l-2 border-l-gray-300' : ''"
              >
                {{ DIFFICULTY_LABEL[group.difficulty] }}
              </th>
            </tr>
            <tr class="border-b border-gray-200 bg-gray-50">
              <template v-for="(group, gi) in groups" :key="group.difficulty">
                <th
                  v-for="(level, li) in group.levels"
                  :key="level.id"
                  scope="col"
                  class="table-header font-normal normal-case"
                  :class="[
                    gi > 0 && li === 0 ? 'border-l-2 border-l-gray-300' : '',
                    level.is_active ? '' : 'text-gray-400',
                  ]"
                >
                  {{ level.size }}×{{ level.size }}
                  <span v-if="!level.is_active" class="block text-[10px]">숨김</span>
                </th>
              </template>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="d in days"
              :key="d.date"
              class="border-b border-gray-200"
              :class="[d.date === KST_TODAY && 'bg-blue-50', isFuture(d.date) && 'text-gray-400']"
            >
              <td class="table-cell tabular-nums whitespace-nowrap">
                <span :class="d.date === KST_TODAY ? 'font-bold text-blue-700' : 'font-medium'">
                  {{ d.date }}
                </span>
                <span
                  v-if="d.date === KST_TODAY"
                  class="ml-2 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white"
                >
                  TODAY
                </span>
              </td>
              <td class="table-cell text-center text-xs" :class="weekdayClass(d.weekday)">
                {{ d.weekday }}
              </td>
              <!-- 칸 전체가 과녁이다 — ● 하나는 누르기엔 너무 작다 -->
              <td
                v-for="(level, ci) in columns"
                :key="level.id"
                class="border-b border-gray-200 p-0 text-center"
                :class="
                  ci > 0 && columns[ci - 1]?.difficulty !== level.difficulty
                    ? 'border-l-2 border-l-gray-300'
                    : ''
                "
              >
                <button
                  v-if="cellAt(d.date, level.id)"
                  type="button"
                  class="h-full w-full cursor-pointer px-3 py-2.5 text-sm transition-colors hover:bg-green-50 focus-visible:bg-green-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500"
                  :aria-label="`${d.date} ${level.size}×${level.size} ${DIFFICULTY_LABEL[level.difficulty]} 문제와 기록 ${cellAt(d.date, level.id)?.ranks ?? 0}건 보기`"
                  @click="openPuzzleId = cellAt(d.date, level.id)?.id ?? null"
                >
                  <span class="text-green-600">●</span>
                  <span
                    v-if="(cellAt(d.date, level.id)?.ranks ?? 0) > 0"
                    class="ml-1 text-xs text-gray-500 tabular-nums"
                  >
                    {{ cellAt(d.date, level.id)?.ranks }}
                  </span>
                </button>
                <span v-else-if="isFuture(d.date)" class="block px-3 py-2.5 text-sm text-gray-300">
                  ·
                </span>
                <span v-else class="block px-3 py-2.5 text-sm text-red-400" title="문제가 없습니다">
                  —
                </span>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <!-- 연습 풀은 날짜와 무관한 누적치라 표 아래에 붙인다 -->
            <tr class="bg-gray-50">
              <th
                scope="row"
                colspan="2"
                class="table-cell text-left text-xs font-semibold text-gray-600"
              >
                연습 풀 누적
              </th>
              <td
                v-for="(level, ci) in columns"
                :key="level.id"
                class="table-cell text-center text-xs text-gray-600 tabular-nums"
                :class="
                  ci > 0 && columns[ci - 1]?.difficulty !== level.difficulty
                    ? 'border-l-2 border-l-gray-300'
                    : ''
                "
              >
                {{ poolOf(level.id) }}
              </td>
            </tr>
          </tfoot>
        </table>
      </section>
    </div>

    <SudokuPuzzleModal
      v-if="openPuzzleId !== null"
      :puzzle-id="openPuzzleId"
      @close="openPuzzleId = null"
    />
  </div>
</template>
