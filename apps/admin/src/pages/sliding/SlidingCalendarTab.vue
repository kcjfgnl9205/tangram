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

const cursor = ref(new Date(`${KST_TODAY}T00:00:00`))
const images = ref<SlidingImage[]>([])
const daily = ref<Map<string, number>>(new Map())
const loading = ref(false)
const error = ref<string | null>(null)
const picking = ref<string | null>(null)

const year = computed(() => cursor.value.getFullYear())
const month = computed(() => cursor.value.getMonth())
const label = computed(() => `${year.value}년 ${month.value + 1}월`)

const imageById = computed(() => new Map(images.value.map((i) => [i.id, i])))

const pad = (n: number) => String(n).padStart(2, '0')
const keyOf = (day: number) => `${year.value}-${pad(month.value + 1)}-${pad(day)}`

/** 1일이 무슨 요일인지에 맞춰 앞을 비우고, 그 달의 날짜를 채운다 */
const cells = computed(() => {
  const first = new Date(year.value, month.value, 1).getDay()
  const last = new Date(year.value, month.value + 1, 0).getDate()
  const out: (number | null)[] = Array.from({ length: first }, () => null)
  for (let d = 1; d <= last; d += 1) out.push(d)
  return out
})

const todayMissing = computed(() => !daily.value.has(KST_TODAY))

async function load() {
  loading.value = true
  error.value = null
  const from = `${year.value}-${pad(month.value + 1)}-01`
  const to = `${year.value}-${pad(month.value + 1)}-${pad(new Date(year.value, month.value + 1, 0).getDate())}`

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
  <div class="flex flex-col gap-4">
    <div
      v-if="error"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm whitespace-pre-line text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <div
      v-if="todayMissing"
      class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
      role="status"
    >
      오늘({{ KST_TODAY }}) 칸이 비어 있습니다. 사용자에게는 가장 최근 과거 그림이 나갑니다.
    </div>

    <div class="flex items-center justify-between">
      <h2 class="text-heading-md text-gray-900">{{ label }}</h2>
      <div class="flex gap-2">
        <button
          type="button"
          class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
          @click="move(-1)"
        >
          ← 이전
        </button>
        <button
          type="button"
          class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
          @click="move(1)"
        >
          다음 →
        </button>
      </div>
    </div>

    <div class="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-500">
      <span v-for="d in ['일', '월', '화', '수', '목', '금', '토']" :key="d">{{ d }}</span>
    </div>

    <div class="grid grid-cols-7 gap-1">
      <div v-for="(day, i) in cells" :key="i" class="aspect-square">
        <template v-if="day !== null">
          <button
            type="button"
            class="group relative h-full w-full overflow-hidden rounded-lg border text-left transition-colors disabled:cursor-not-allowed"
            :class="[
              keyOf(day) === KST_TODAY ? 'border-blue-600' : 'border-gray-200',
              keyOf(day) < KST_TODAY ? 'opacity-50' : 'hover:border-blue-400',
            ]"
            :disabled="keyOf(day) < KST_TODAY"
            @click="picking = keyOf(day)"
          >
            <img
              v-if="daily.get(keyOf(day))"
              :src="slidingImageSrc(imageById.get(daily.get(keyOf(day))!)?.thumbnail_url ?? '')"
              alt=""
              class="absolute inset-0 h-full w-full object-cover"
            />
            <span
              class="absolute top-0.5 left-1 text-[11px] font-semibold"
              :class="daily.get(keyOf(day)) ? 'text-white drop-shadow' : 'text-gray-500'"
            >
              {{ day }}
            </span>
          </button>
          <button
            v-if="daily.get(keyOf(day)) && keyOf(day) >= KST_TODAY"
            type="button"
            class="mt-0.5 w-full text-[11px] text-red-600"
            @click="remove(keyOf(day))"
          >
            비우기
          </button>
        </template>
      </div>
    </div>

    <p class="text-xs text-gray-500">
      지난 날짜는 바꿀 수 없습니다 — 그날 올라간 기록의 근거가 사라집니다.
    </p>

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

    <p v-if="loading" class="text-sm text-gray-400">불러오는 중…</p>
  </div>
</template>
