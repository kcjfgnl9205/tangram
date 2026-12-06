<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  fetchMemoryBackImage,
  fetchMemoryCardImages,
  fetchMemoryCategories,
  fetchMemoryLevels,
  fetchMemoryRankings,
  getCategoryName,
  MemoryRankingList,
  pairsOf,
  poolFor,
  type CategoryChoice,
  type MemoryCardImage,
} from '@/entities/memory'
import { MemoryBoard } from '@/features/memory-game'
import { Button, Loading } from '@/shared/ui'
import type { Locale, MemoryCategory, MemoryLevel, MemoryRanking } from '@/shared/types'

const { t, locale } = useI18n()

const levels = ref<MemoryLevel[]>([])
const images = ref<MemoryCardImage[]>([])
const categories = ref<MemoryCategory[]>([])
const categoryChoice = ref<CategoryChoice>('all')
const backImage = ref<string | null>(null)
const loading = ref(true)
const failed = ref(false)

const selectedId = ref<number | null>(null)
const playing = ref(false)
// 같은 난이도를 다시 시작할 때 보드를 새로 만들기 위한 키
const round = ref(0)

const rankings = ref<MemoryRanking[]>([])
const rankingLoading = ref(false)

// 카테고리가 하나라도 있으면 고르게 한다(카테고리별 뒷면이 적용되려면 선택이 필요하다).
// 하나도 없을 때만 단계를 건너뛴다
const showCategories = computed(() => categories.value.length >= 1)
const pool = computed(() =>
  poolFor(images.value, categories.value, showCategories.value ? categoryChoice.value : 'all'),
)

// 이미지가 짝 수보다 적으면 그 난이도는 고를 수 없다
const canPlay = (level: MemoryLevel, count: number) => pairsOf(level.size) <= count
const isPlayable = (level: MemoryLevel) => canPlay(level, pool.value.length)
const isCategoryPlayable = (choice: CategoryChoice) => {
  const count = poolFor(images.value, categories.value, choice).length
  return levels.value.some((l) => canPlay(l, count))
}
const selected = computed(() => levels.value.find((l) => l.id === selectedId.value) ?? null)

async function loadRankings() {
  if (selectedId.value === null) return
  rankingLoading.value = true
  try {
    rankings.value = await fetchMemoryRankings(selectedId.value)
  } catch (e) {
    console.error(e)
    rankings.value = []
  } finally {
    rankingLoading.value = false
  }
}

onMounted(async () => {
  try {
    ;[levels.value, images.value, categories.value, backImage.value] = await Promise.all([
      fetchMemoryLevels(),
      fetchMemoryCardImages(),
      fetchMemoryCategories(),
      fetchMemoryBackImage(),
    ])
    selectedId.value = levels.value.find(isPlayable)?.id ?? levels.value[0]?.id ?? null
  } catch (e) {
    console.error(e)
    failed.value = true
  } finally {
    loading.value = false
  }
})

// 카테고리를 바꿔 이미지가 모자라게 되면 고를 수 있는 첫 난이도로 옮긴다
watch(pool, () => {
  if (selected.value && isPlayable(selected.value)) return
  selectedId.value = levels.value.find(isPlayable)?.id ?? selectedId.value
})

watch([selectedId, playing], () => {
  if (!playing.value) void loadRankings()
})

// 뒷면: 고른 카테고리의 뒷면 → 전체 기본 뒷면 → (null 이면 기본 디자인)
const activeBackImage = computed(() => {
  const choice = showCategories.value ? categoryChoice.value : 'all'
  const category = categories.value.find((c) => c.id === choice)
  return category?.back_image_url || backImage.value
})

const categoryOptions = computed(() => [
  ...categories.value.map((c) => ({
    value: c.id as CategoryChoice,
    label: getCategoryName(c, locale.value as Locale),
  })),
  { value: 'all' as CategoryChoice, label: t('memory.category.all') },
])

const start = () => {
  round.value += 1
  playing.value = true
}
</script>

<template>
  <!-- 어린이가 주 사용자라 밝은 배경 · 큰 글씨 · 큰 버튼으로 간다 -->
  <div class="flex-1 bg-gradient-to-b from-amber-50 via-sky-50 to-white">
    <!-- 플레이 중에는 제목을 걷어 내 판을 최대한 크게 쓴다 -->
    <div
      class="w-full mx-auto px-5 pb-16"
      :class="playing ? 'max-w-[1000px] pt-5' : 'max-w-[760px] pt-10'"
    >
      <h1 v-if="!playing" class="text-display-md font-extrabold tracking-[-0.03em] text-neutral-800">
        <span aria-hidden="true">🃏</span> {{ t('memory.title') }}
      </h1>
      <p v-if="!playing" class="mt-3 text-body-lg text-neutral-600">{{ t('memory.lead') }}</p>

      <div v-if="loading" class="py-20"><Loading /></div>

      <p v-else-if="failed" class="py-20 text-center text-body-lg text-neutral-500">
        {{ t('memory.loadFail') }}
      </p>

      <p v-else-if="levels.length === 0" class="py-20 text-center text-body-lg text-neutral-500">
        {{ t('memory.empty') }}
      </p>

      <div v-else-if="playing && selected">
        <MemoryBoard
          :key="round"
          :level-id="selected.id"
          :size="selected.size"
          :images="pool"
          :back-image="activeBackImage"
          @retry="start"
          @exit="playing = false"
        />
      </div>

      <template v-else>
        <fieldset v-if="showCategories" class="mt-8">
          <legend class="flex items-center gap-2 text-heading-sm font-bold text-neutral-800">
            <span
              class="grid place-items-center w-8 h-8 rounded-full bg-orange-500 text-body-md text-white"
              aria-hidden="true"
              >1</span
            >
            {{ t('memory.category.title') }}
          </legend>
          <div class="mt-4 flex flex-wrap gap-3">
            <label
              v-for="choice in categoryOptions"
              :key="choice.value"
              class="relative"
              :class="
                isCategoryPlayable(choice.value) ? 'cursor-pointer' : 'cursor-not-allowed opacity-40'
              "
            >
              <input
                v-model="categoryChoice"
                type="radio"
                name="memory-category"
                class="peer sr-only"
                :value="choice.value"
                :disabled="!isCategoryPlayable(choice.value)"
              />
              <span class="block min-h-14 px-6 py-3 grid place-items-center rounded-2xl border-2 border-amber-200 bg-white text-heading-sm font-bold text-neutral-600 shadow-sm transition-transform duration-150 active:scale-95 peer-checked:border-sky-500 peer-checked:bg-sky-100 peer-checked:text-sky-700 peer-checked:shadow-md peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky-500">{{ choice.label }}</span>
            </label>
          </div>
        </fieldset>

        <fieldset class="mt-8">
          <legend class="flex items-center gap-2 text-heading-sm font-bold text-neutral-800">
            <span
              class="grid place-items-center w-8 h-8 rounded-full bg-orange-500 text-body-md text-white"
              aria-hidden="true"
              >{{ showCategories ? 2 : 1 }}</span
            >
            {{ t('memory.level.title') }}
          </legend>
          <div class="mt-4 flex flex-wrap gap-3">
            <label
              v-for="(level, i) in levels"
              :key="level.id"
              class="relative"
              :class="isPlayable(level) ? 'cursor-pointer' : 'cursor-not-allowed opacity-40'"
            >
              <input
                v-model="selectedId"
                type="radio"
                name="memory-level"
                class="peer sr-only"
                :value="level.id"
                :disabled="!isPlayable(level)"
              />
              <span class="block min-h-14 px-6 py-3 grid place-items-center rounded-2xl border-2 border-amber-200 bg-white text-heading-sm font-bold text-neutral-600 shadow-sm transition-transform duration-150 active:scale-95 peer-checked:border-sky-500 peer-checked:bg-sky-100 peer-checked:text-sky-700 peer-checked:shadow-md peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky-500 tabular-nums">
                {{ level.size }} × {{ level.size }}
                <!-- 별이 많을수록 어렵다 — 숫자를 모르는 저학년도 감으로 고를 수 있게 -->
                <span class="text-body-sm" aria-hidden="true">{{ '⭐'.repeat(Math.min(i + 1, 5)) }}</span>
              </span>
            </label>
          </div>
        </fieldset>

        <button
          type="button"
          class="mt-10 w-full sm:w-auto min-h-16 px-14 rounded-full bg-orange-500 text-heading-sm font-extrabold text-white shadow-[0_6px_0_var(--color-orange-700)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_var(--color-orange-700)] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:shadow-[0_6px_0_var(--color-neutral-400)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-500"
          :disabled="!selected || !isPlayable(selected)"
          @click="start"
        >
          <span aria-hidden="true">▶</span> {{ t('memory.start') }}
        </button>

        <section
          class="mt-12 p-5 rounded-3xl bg-white border-2 border-amber-100 shadow-sm"
          aria-labelledby="memory-ranking-title"
        >
          <h2 id="memory-ranking-title" class="text-heading-sm font-bold text-neutral-800">
            <span aria-hidden="true">🏆</span> {{ t('memory.ranking.title') }}
            <span v-if="selected" class="text-neutral-500 font-medium tabular-nums">
              · {{ selected.size }} × {{ selected.size }}
            </span>
          </h2>
          <div class="mt-3">
            <div v-if="rankingLoading" class="py-8"><Loading /></div>
            <MemoryRankingList v-else :rankings="rankings" />
          </div>
        </section>
      </template>
    </div>
  </div>
</template>
