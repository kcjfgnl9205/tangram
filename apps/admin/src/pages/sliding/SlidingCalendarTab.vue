<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { clearDaily, fetchDaily, fetchImages, setDaily } from '@/entities/sliding/api/sliding.api'
import { slidingImageSrc } from '@/entities/sliding/lib'
import type { SlidingDaily } from '@/shared/lib/slidingPending'
import type { SlidingImage } from '@/shared/types/types'

/**
 * 날짜별 오늘의 이미지.
 *
 * 지난 날짜는 바꿀 수 없다 — 그날 올라간 기록의 근거가 사라지기 때문이다.
 * 하루가 바뀌는 기준은 서버와 같은 한국 자정이다.
 */
const KST_TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

const cursor = ref(new Date(`${KST_TODAY}T00:00:00`))
const images = ref<SlidingImage[]>([])
const daily = ref<Map<string, number>>(new Map())
const loading = ref(false)
const error = ref<string | null>(null)
const picking = ref<string | null>(null)
/** 지난 날짜를 접어 둔다 — 채울 곳은 앞날이라 기본은 '숨김' 이다 */
const showPast = ref(false)

const year = computed(() => cursor.value.getFullYear())
const month = computed(() => cursor.value.getMonth())
const label = computed(() => `${year.value}년 ${month.value + 1}월`)

const imageById = computed(() => new Map(images.value.map((i) => [i.id, i])))

const pad = (n: number) => String(n).padStart(2, '0')
const lastDayOf = (y: number, m: number) => new Date(y, m + 1, 0).getDate()

interface Row {
  date: string
  day: number
  weekday: string
  past: boolean
  today: boolean
  image: SlidingImage | null
  /** 꽂혀 있는데 목록에서 내려간 그림 — 썸네일을 못 찾는다 */
  missingImage: boolean
}

const rows = computed<Row[]>(() => {
  const out: Row[] = []
  for (let d = 1; d <= lastDayOf(year.value, month.value); d += 1) {
    const date = `${year.value}-${pad(month.value + 1)}-${pad(d)}`
    const imageId = daily.value.get(date)
    out.push({
      date,
      day: d,
      weekday: WEEKDAYS[new Date(year.value, month.value, d).getDay()] as string,
      past: date < KST_TODAY,
      today: date === KST_TODAY,
      image: imageId ? (imageById.value.get(imageId) ?? null) : null,
      missingImage: imageId !== undefined && !imageById.value.has(imageId),
    })
  }
  return out
})

/** 주말만 색을 달리한다 — 한 달치 행에서 주 경계를 눈으로 끊어 준다 */
const weekdayClass = (weekday: string) => {
  if (weekday === '일') return 'text-red-500'
  if (weekday === '토') return 'text-blue-500'
  return ''
}

const visibleRows = computed(() =>
  showPast.value ? rows.value : rows.value.filter((r) => !r.past),
)
const pastCount = computed(() => rows.value.filter((r) => r.past).length)
const emptyAhead = computed(() => rows.value.filter((r) => !r.past && !r.image).length)

const todayMissing = computed(() => !daily.value.has(KST_TODAY))

async function load() {
  loading.value = true
  error.value = null
  const from = `${year.value}-${pad(month.value + 1)}-01`
  const to = `${year.value}-${pad(month.value + 1)}-${pad(lastDayOf(year.value, month.value))}`

  const [imageResult, dailyResult] = await Promise.all([fetchImages(), fetchDaily(from, to)])
  if (imageResult.error) error.value = imageResult.error
  if (dailyResult.error) error.value = dailyResult.error

  images.value = imageResult.images.filter((i) => i.is_active)
  daily.value = new Map(dailyResult.daily.map((d: SlidingDaily) => [d.puzzle_date, d.image_id]))
  loading.value = false
}

onMounted(load)
watch(cursor, load)

const move = (delta: number) => {
  cursor.value = new Date(year.value, month.value + delta, 1)
}

async function choose(imageId: number) {
  const date = picking.value
  if (!date) return
  picking.value = null
  const result = await setDaily(date, imageId)
  if (result.error) error.value = result.error
  await load()
}

async function remove(date: string) {
  const result = await clearDaily(date)
  if (result.error) error.value = result.error
  await load()
}
</script>

<template>
  <div class="space-y-4">
    <p class="text-sm text-gray-500">
      날짜마다 그날의 그림을 미리 꽂아 둡니다. 랭킹은 <strong>이 그림으로 푼 기록만</strong>
      올라갑니다. 지난 날짜는 바꿀 수 없습니다 — 그날 올라간 기록의 근거가 사라집니다.
    </p>

    <div
      v-if="error"
      class="rounded border border-red-200 bg-red-50 p-3 text-sm whitespace-pre-line text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="todayMissing"
      class="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
      role="status"
    >
      오늘({{ KST_TODAY }}) 칸이 비어 있습니다. 사용자에게는 가장 최근 과거 그림이 나갑니다.
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <button type="button" class="btn-secondary btn-small" @click="move(-1)">← 이전</button>
        <h2 class="min-w-32 text-center text-base font-semibold text-gray-900">{{ label }}</h2>
        <button type="button" class="btn-secondary btn-small" @click="move(1)">다음 →</button>
      </div>
      <div class="flex items-center gap-3 text-sm text-gray-500">
        <span v-if="emptyAhead > 0">앞으로 비어 있는 날 {{ emptyAhead }}일</span>
        <label v-if="pastCount > 0" class="flex cursor-pointer items-center gap-1.5">
          <input v-model="showPast" type="checkbox" class="h-4 w-4" />
          지난 날짜도 보기
        </label>
      </div>
    </div>

    <p v-if="loading" class="py-16 text-center text-gray-500">불러오는 중…</p>

    <p v-else-if="visibleRows.length === 0" class="py-16 text-center text-gray-500">
      이 달에 남은 날짜가 없습니다.
    </p>

    <table v-else class="w-full border-collapse">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50">
          <th scope="col" class="table-header w-28 text-left">날짜</th>
          <th scope="col" class="table-header w-12">요일</th>
          <th scope="col" class="table-header text-left">그림</th>
          <th scope="col" class="table-header w-44">관리</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in visibleRows"
          :key="row.date"
          class="border-b border-gray-200"
          :class="[row.past && 'opacity-50', row.today && 'bg-blue-50/60']"
        >
          <td class="table-cell tabular-nums">
            {{ row.date.slice(5) }}
            <span v-if="row.today" class="ml-1 text-xs font-semibold text-blue-600">오늘</span>
          </td>
          <td class="table-cell text-center" :class="weekdayClass(row.weekday)">
            {{ row.weekday }}
          </td>
          <td class="table-cell">
            <div v-if="row.image" class="flex items-center gap-3">
              <img
                :src="slidingImageSrc(row.image.thumbnail_url)"
                alt=""
                class="h-10 w-10 shrink-0 rounded object-cover"
              />
              <span class="truncate">
                #{{ row.image.id }}
                <span v-if="row.image.author" class="text-gray-500">· {{ row.image.author }}</span>
              </span>
            </div>
            <!-- 꽂아 둔 그림을 목록에서 내리면 썸네일을 못 찾는다. 비어 있다고 하면 거짓말이다 -->
            <span v-else-if="row.missingImage" class="text-amber-700">
              노출이 꺼진 그림입니다 — 다시 고르세요.
            </span>
            <span v-else class="text-gray-400">비어 있음</span>
          </td>
          <td class="table-cell text-center">
            <div class="flex justify-center gap-2">
              <button
                type="button"
                class="btn-secondary btn-small disabled:cursor-not-allowed disabled:opacity-40"
                :disabled="row.past"
                @click="picking = row.date"
              >
                {{ row.image || row.missingImage ? '바꾸기' : '고르기' }}
              </button>
              <button
                v-if="row.image || row.missingImage"
                type="button"
                class="btn-danger btn-small disabled:cursor-not-allowed disabled:opacity-40"
                :disabled="row.past"
                @click="remove(row.date)"
              >
                비우기
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- 그림 고르기 -->
    <div
      v-if="picking"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="picking = null"
    >
      <div class="flex max-h-[80vh] w-full max-w-3xl flex-col rounded-xl bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h3 class="text-base font-semibold text-gray-900">{{ picking }} 그림 고르기</h3>
          <button type="button" class="text-sm text-gray-500" @click="picking = null">닫기</button>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto p-5">
          <p v-if="images.length === 0" class="py-10 text-center text-sm text-gray-400">
            노출 중인 그림이 없습니다.
          </p>
          <div v-else class="grid grid-cols-3 gap-3 sm:grid-cols-5">
            <button
              v-for="image in images"
              :key="image.id"
              type="button"
              class="overflow-hidden rounded-lg border-2 border-transparent hover:border-blue-500"
              @click="choose(image.id)"
            >
              <img
                :src="slidingImageSrc(image.thumbnail_url)"
                alt=""
                class="aspect-square w-full object-cover"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
