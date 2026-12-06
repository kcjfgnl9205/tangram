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
  <div class="w-full max-w-[760px] mx-auto px-5 pt-11 pb-16">
    <h1 class="text-heading-lg font-bold tracking-[-0.035em] text-ink">{{ t('memory.title') }}</h1>
    <p class="mt-2 text-body-md text-ink-3">{{ t('memory.lead') }}</p>

    <div v-if="loading" class="py-20"><Loading /></div>

    <p v-else-if="failed" class="py-20 text-center text-body-md text-ink-3">
      {{ t('memory.loadFail') }}
    </p>

    <p v-else-if="levels.length === 0" class="py-20 text-center text-body-md text-ink-3">
      {{ t('memory.empty') }}
    </p>

    <div v-else-if="playing && selected" class="mt-8">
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
        <legend class="text-body-md font-bold text-ink">{{ t('memory.category.title') }}</legend>
        <div class="mt-3 flex flex-wrap gap-2">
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
            <span
              class="block px-5 py-3 rounded-card border border-line text-body-md font-semibold text-ink-2 transition-colors peer-checked:border-primary peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
            >
              {{ choice.label }}
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset class="mt-8">
        <legend class="text-body-md font-bold text-ink">{{ t('memory.level.title') }}</legend>
        <div class="mt-3 flex flex-wrap gap-2">
          <label
            v-for="level in levels"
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
            <span
              class="block px-5 py-3 rounded-card border border-line text-body-md font-semibold text-ink-2 tabular-nums transition-colors peer-checked:border-primary peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
            >
              {{ level.size }} × {{ level.size }}
            </span>
          </label>
        </div>
      </fieldset>

      <Button
        variant="btn-blue"
        class="mt-6 w-full sm:w-auto sm:px-10"
        :disabled="!selected || !isPlayable(selected)"
        @click="start"
      >
        {{ t('memory.start') }}
      </Button>

      <section class="mt-12" aria-labelledby="memory-ranking-title">
        <h2 id="memory-ranking-title" class="text-body-lg font-bold text-ink">
          {{ t('memory.ranking.title') }}
          <span v-if="selected" class="text-ink-3 font-normal tabular-nums">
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
</template>
