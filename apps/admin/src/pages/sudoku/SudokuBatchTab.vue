<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  DIFFICULTY_LABEL,
  fetchLevels,
  fetchPool,
  fetchRecent,
  generateToday,
  type SudokuLevel,
  type SudokuPoolRow,
  type SudokuRecentRow,
} from '@/entities/sudoku'

/**
 * 배치가 도는 게임은 스도쿠가 처음이다. **조용히 멈춘 것을 알아차릴 데가 없으면
 * 안 된다** — 최근 며칠을 표로 깔아 빠진 날이 눈에 띄게 한다.
 */
const DAYS = 14

const levels = ref<SudokuLevel[]>([])
const recent = ref<SudokuRecentRow[]>([])
const pool = ref<SudokuPoolRow[]>([])
const isLoading = ref(false)
const running = ref(false)
const error = ref<string | null>(null)
const notice = ref<string | null>(null)

/** 'YYYY-MM-DD' — 서버와 같은 KST 기준으로 센다 */
const kstToday = () => {
  const now = new Date()
  const kst = new Date(now.getTime() + (now.getTimezoneOffset() + 540) * 60_000)
  return kst.toISOString().slice(0, 10)
}

const days = computed(() => {
  const out: string[] = []
  const base = new Date(`${kstToday()}T00:00:00Z`)
  for (let i = 0; i < DAYS; i += 1) {
    out.push(new Date(base.getTime() - i * 86_400_000).toISOString().slice(0, 10))
  }
  return out
})

/** '날짜|단계' → 있다 */
const made = computed(() => {
  const set = new Set<string>()
  recent.value.forEach((row) => set.add(`${row.puzzle_date}|${row.level_id}`))
  return set
})

const missingToday = computed(() => {
  const today = kstToday()
  return levels.value.filter((l) => l.is_active && !made.value.has(`${today}|${l.id}`))
})

async function load() {
  isLoading.value = true
  const [lv, rc, pl] = await Promise.all([fetchLevels(), fetchRecent(DAYS), fetchPool()])
  error.value = lv.error ?? rc.error ?? pl.error ?? null
  levels.value = lv.levels
  recent.value = rc.rows
  pool.value = pl.rows
  isLoading.value = false
}
onMounted(load)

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
  <div class="space-y-4">
    <p class="text-sm text-gray-500">
      매일 한국시각 자정에 단계마다 오늘의 문제를 하나씩 만듭니다. 빠진 날이 있으면 아래 표에
      빈칸으로 보입니다. <strong>배치가 걸러도 서비스는 멈추지 않습니다</strong> — 가장 최근 날짜의
      문제가 대신 나옵니다. 지난 문제는 사라지지 않고 '자유 연습' 풀이 됩니다.
    </p>

    <div
      v-if="error"
      class="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="missingToday.length > 0"
      class="p-3 bg-amber-50 border border-amber-200 rounded text-amber-800 text-sm"
      role="status"
    >
      오늘자 문제가 없는 단계가 있습니다 —
      {{ missingToday.map((l) => `${l.size}×${l.size} ${DIFFICULTY_LABEL[l.difficulty]}`).join(', ') }}. 자동 생성(pg_cron)이 켜져
      있는지 확인하거나, 아래 버튼으로 지금 만드세요.
    </div>

    <div class="flex items-center gap-3 flex-wrap">
      <button
        type="button"
        class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        :disabled="running"
        @click="run"
      >
        {{ running ? '만드는 중…' : '오늘자 지금 만들기' }}
      </button>
      <p v-if="notice" class="text-sm text-gray-600" role="status">{{ notice }}</p>
    </div>

    <p v-if="isLoading" class="py-16 text-center text-gray-500">불러오는 중…</p>

    <template v-else>
      <section>
        <h2 class="mb-2 text-sm font-semibold text-gray-700">연습 풀 (단계별 누적 문제 수)</h2>
        <ul class="flex gap-2 flex-wrap">
          <li
            v-for="row in pool"
            :key="row.level_id"
            class="px-3 py-1.5 rounded-lg bg-gray-100 text-sm text-gray-700 tabular-nums"
          >
            {{ row.size }} × {{ row.size }} {{ DIFFICULTY_LABEL[row.difficulty] }} — {{ row.total }}개
          </li>
        </ul>
      </section>

      <section>
        <h2 class="mb-2 text-sm font-semibold text-gray-700">최근 {{ DAYS }}일 생성 현황</h2>
        <table class="w-full border-collapse">
          <thead>
            <tr class="border-b border-gray-200 bg-gray-50">
              <th scope="col" class="table-header text-left">날짜</th>
              <th v-for="level in levels" :key="level.id" scope="col" class="table-header">
                {{ level.size }} × {{ level.size }}
                <br />{{ DIFFICULTY_LABEL[level.difficulty] }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="day in days" :key="day" class="border-b border-gray-200">
              <td class="table-cell font-medium tabular-nums">{{ day }}</td>
              <td v-for="level in levels" :key="level.id" class="table-cell text-center">
                <span v-if="made.has(`${day}|${level.id}`)" class="text-green-600">●</span>
                <span v-else class="text-red-400" :title="'문제가 없습니다'">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
  </div>
</template>
