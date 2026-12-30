<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  fetchMemoryBackImage,
  fetchMemoryCardImages,
  fetchMemoryLevels,
  fetchMemoryThemes,
  MemoryCardBack,
  MemoryRankingModal,
  pairsOf,
  pickDailyTheme,
  type MemoryCardImage,
} from '@/entities/memory'
import { MemoryBoard } from '@/features/memory-game'
import { soundMuted, toggleSoundMuted } from '@/shared/lib'
import { Button, GameLayout, Loading, PanelSection, Radio, Toggle } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import MemoryInfoModal from './MemoryInfoModal.vue'
import type { Locale, MemoryLevel, MemoryTheme } from '@/shared/types'

const { t, locale } = useI18n()
const modalStore = useModalStore()

const levels = ref<MemoryLevel[]>([])
const themes = ref<MemoryTheme[]>([])
const images = ref<MemoryCardImage[]>([])
const defaultBack = ref<string | null>(null)
const loading = ref(true)
const failed = ref(false)

const selectedId = ref<number | null>(null)
/** 테마를 가리지 않고 모든 카드에서 뽑는다 */
const ALL = 'all'
const themeId = ref<number | typeof ALL>(ALL)
const playing = ref(false)
// 같은 판을 다시 시작할 때 보드를 새로 만들기 위한 키
const round = ref(0)

const poolOf = (id: number | typeof ALL) =>
  images.value
    // 숨긴 테마의 카드는 '전체' 에서도 뺀다
    .filter((image) =>
      id === ALL
        ? image.theme_id === null || themes.value.some((theme) => theme.id === image.theme_id)
        : image.theme_id === id,
    )
    .map((image) => image.image_url)
const pool = computed(() => poolOf(themeId.value))
const themeName = (theme: MemoryTheme) => theme[`name_${locale.value as Locale}`]
const backImage = computed(
  () =>
    themes.value.find((theme) => theme.id === themeId.value)?.back_image_url ?? defaultBack.value,
)

// 이미지가 짝 수보다 적으면 그 판은 고를 수 없다
const isPlayable = (level: MemoryLevel, count = pool.value.length) =>
  pairsOf(level.row_count, level.col_count) <= count
/** 가장 작은 판도 못 채우는 테마는 고를 수 없고, 오늘의 테마로도 뽑지 않는다 */
const playableThemes = computed(() =>
  themes.value.filter((theme) =>
    levels.value.some((level) => isPlayable(level, poolOf(theme.id).length)),
  ),
)
const todayThemeId = ref<number | null>(null)
const selected = computed(() => levels.value.find((l) => l.id === selectedId.value) ?? null)
const ready = computed(() => !loading.value && !failed.value && levels.value.length > 0)

// Toggle 은 '켜짐' 을 받는데 저장된 값은 '꺼짐' 이라 뒤집어 넘긴다
const soundOn = computed({
  get: () => !soundMuted.value,
  set: () => toggleSoundMuted(),
})

onMounted(async () => {
  try {
    ;[levels.value, themes.value, images.value, defaultBack.value] = await Promise.all([
      fetchMemoryLevels(),
      fetchMemoryThemes(),
      fetchMemoryCardImages(),
      fetchMemoryBackImage(),
    ])
    todayThemeId.value = pickDailyTheme(playableThemes.value.map((theme) => theme.id))
    themeId.value = todayThemeId.value ?? ALL
    selectedId.value =
      levels.value.find((level) => isPlayable(level))?.id ?? levels.value[0]?.id ?? null
  } catch (e) {
    console.error(e)
    failed.value = true
  } finally {
    loading.value = false
  }
})

// 고른 판을 채울 만큼 카드가 없는 테마로 바꾸면, 할 수 있는 가장 작은 판으로 옮긴다
watch(themeId, () => {
  if (selected.value && isPlayable(selected.value)) return
  selectedId.value = levels.value.find((level) => isPlayable(level))?.id ?? selectedId.value
})

// 판이나 테마를 바꾸면 진행 중인 게임을 접고 시작 전 상태로 돌아간다.
// 바로 새 판을 깔면 하던 판이 말없이 날아가므로, 시작은 한 번 더 누르게 한다.
watch([selectedId, themeId], () => {
  playing.value = false
})

const start = () => {
  round.value += 1
  playing.value = true
}

const openInfo = () => modalStore.onOpen(MemoryInfoModal)

const openRanking = () => {
  if (!selected.value) return
  modalStore.onOpen(MemoryRankingModal, {
    levelId: selected.value.id,
    rowCount: selected.value.row_count,
    colCount: selected.value.col_count,
  })
}

// 시작 전에도 뒤집힌 카드가 깔려 있는 것처럼 보이게 한다 — MemoryBoard 와 같은 식으로 폭을 잡는다
const placeholderCells = computed(() =>
  selected.value ? selected.value.row_count * selected.value.col_count : 0,
)
const placeholderWidth = computed(() => {
  if (!selected.value) return {}
  const { row_count: rows, col_count: cols } = selected.value
  return { width: `min(100%, 820px, calc((100dvh - 10rem) * ${cols} / ${rows}))` }
})
const placeholderGrid = computed(() =>
  selected.value
    ? { gridTemplateColumns: `repeat(${selected.value.col_count}, minmax(0, 1fr))` }
    : {},
)
</script>

<template>
  <GameLayout>
    <!-- ───────── 왼쪽(모바일에선 위): 게임 ───────── -->
    <div v-if="loading" class="py-20"><Loading /></div>

    <p v-else-if="failed" class="py-20 text-center text-body-md text-ink-3">
      {{ t('memory.loadFail') }}
    </p>

    <p v-else-if="levels.length === 0" class="py-20 text-center text-body-md text-ink-3">
      {{ t('memory.empty') }}
    </p>

    <template v-else>
      <MemoryBoard
        v-if="playing && selected"
        :key="round"
        :level-id="selected.id"
        :row-count="selected.row_count"
        :col-count="selected.col_count"
        :images="pool"
        :back-image="backImage"
        @retry="start"
        @exit="playing = false"
      />

      <div v-else-if="selected" class="relative mx-auto" :style="placeholderWidth">
        <div class="grid gap-3" :style="placeholderGrid" aria-hidden="true">
          <span v-for="n in placeholderCells" :key="n" class="aspect-square">
            <MemoryCardBack :back-image="backImage" />
          </span>
        </div>

        <!-- 카드 뒷면도 파란색이라 흐리게 덮어야 버튼이 눈에 띈다 -->
        <div
          class="absolute inset-0 grid place-items-center rounded-xl bg-white/50 backdrop-blur-sm"
        >
          <Button
            variant="btn-blue"
            class="h-14 px-8 text-body-lg shadow-modal"
            :disabled="!isPlayable(selected)"
            @click="start"
          >
            {{ t('memory.start') }}
          </Button>
        </div>
      </div>
    </template>

    <!-- ───────── 오른쪽(모바일에선 아래): 속성 ───────── -->
    <template #panelHeader>
      <h1 class="min-w-0 flex-1 truncate text-body-lg font-semibold text-ink">
        {{ t('memory.title') }}
      </h1>
      <button
        type="button"
        class="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-body-xs font-semibold text-ink-3 transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :aria-label="t('memory.info.open')"
        @click="openInfo"
      >
        <span aria-hidden="true">i</span>
      </button>
    </template>

    <template #panel>
      <!-- 판 목록을 못 받았으면 설정도 보여 줄 게 없다 -->
      <template v-if="ready">
        <PanelSection v-if="playableThemes.length" :label="t('memory.theme.title')">
          <!-- 접힌 모양은 SelectBox 와 같게 두되, 키보드로도 고를 수 있게 네이티브로 쓴다 -->
          <select
            v-model="themeId"
            class="h-10 w-full cursor-pointer rounded-control border border-line-strong bg-white px-3 text-body-sm text-ink transition-colors hover:border-ink-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            :aria-label="t('memory.theme.title')"
          >
            <option v-for="theme in playableThemes" :key="theme.id" :value="theme.id">
              {{
                theme.id === todayThemeId
                  ? t('memory.theme.today', { name: themeName(theme) })
                  : themeName(theme)
              }}
            </option>
            <option :value="ALL">{{ t('memory.theme.all') }}</option>
          </select>
        </PanelSection>

        <PanelSection :label="t('memory.level.title')">
          <div class="grid grid-cols-2 gap-x-3 gap-y-2.5">
            <Radio
              v-for="level in levels"
              :key="level.id"
              v-model="selectedId"
              name="memory-level"
              :value="level.id"
              :disabled="!isPlayable(level)"
            >
              <span class="tabular-nums">{{ level.row_count }} × {{ level.col_count }}</span>
            </Radio>
          </div>
        </PanelSection>

        <PanelSection>
          <div class="flex items-center justify-between gap-3">
            <span class="text-body-sm text-ink">{{ t('memory.sound.label') }}</span>
            <Toggle v-model="soundOn" :aria-label="t('memory.sound.label')" />
          </div>
        </PanelSection>

        <PanelSection>
          <div class="flex flex-col gap-2">
            <Button
              variant="btn-blue"
              block
              class="h-11"
              :disabled="!selected || !isPlayable(selected)"
              @click="start"
            >
              {{ playing ? t('memory.result.retry') : t('memory.start') }}
            </Button>
            <Button
              variant="btn-default"
              block
              class="h-11"
              :disabled="!selected"
              @click="openRanking"
            >
              {{ t('memory.ranking.open') }}
            </Button>
          </div>
        </PanelSection>
      </template>
    </template>
  </GameLayout>
</template>
