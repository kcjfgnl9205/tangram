<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  fetchBackImage,
  fetchCardImages,
  fetchThemes,
  moveCardImages,
} from '@/entities/memory/api/memory.api'
import { useModalStore } from '@/shared/stores'
import type { MemoryCardImage, MemoryTheme } from '@/shared/types/types'
import MemoryThemeCard from './MemoryThemeCard.vue'
import MemoryThemeModal from './MemoryThemeModal.vue'

/** 테마마다 뒷면 하나와 앞면 카드 목록을 묶어 보여 준다 */
const emit = defineEmits<{ 'update:activeCount': [count: number] }>()

const modalStore = useModalStore()

const themes = ref<MemoryTheme[]>([])
const images = ref<MemoryCardImage[]>([])
const defaultBack = ref<string | null>(null)
const isLoading = ref(true)
const error = ref<string | null>(null)

async function load() {
  const [themeList, imageList, back] = await Promise.all([
    fetchThemes(),
    fetchCardImages(),
    fetchBackImage(),
  ])
  error.value = themeList.error ?? imageList.error ?? back.error ?? null
  isLoading.value = false
  if (error.value) return
  themes.value = themeList.themes
  images.value = imageList.images
  defaultBack.value = back.url
}
onMounted(load)

const imagesOf = (themeId: number | null) =>
  images.value.filter((image) => image.theme_id === themeId)

// 숨긴 테마의 카드는 게임에 나오지 않으므로 세지 않는다
const activeCount = computed(() => {
  const visible = new Set<number | null>([
    null,
    ...themes.value.filter((theme) => theme.is_active).map((theme) => theme.id),
  ])
  return images.value.filter((image) => image.is_active && visible.has(image.theme_id)).length
})
watch(
  [activeCount, isLoading],
  () => !isLoading.value && !error.value && emit('update:activeCount', activeCount.value),
)

const openCreate = () => modalStore.onOpen(MemoryThemeModal, { onSaved: load })

// ───── 골라서 다른 테마로 옮기기 ─────

const selectedIds = ref<number[]>([])
const target = ref<number | null>(null)
const isMoving = ref(false)

// 지운 이미지가 고른 목록에 남지 않게 한다
watch(images, (list) => {
  selectedIds.value = selectedIds.value.filter((id) => list.some((image) => image.id === id))
})
// 고른 테마를 지웠으면 '테마 없음' 으로 되돌린다
watch(themes, (list) => {
  if (!list.some((theme) => theme.id === target.value)) target.value = null
})

async function move() {
  isMoving.value = true
  const result = await moveCardImages(selectedIds.value, target.value)
  if (result.success) {
    selectedIds.value = []
    await load()
  } else {
    error.value = result.error ?? '옮기지 못했습니다'
  }
  isMoving.value = false
}
</script>

<template>
  <section class="space-y-4">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 class="text-heading-md text-ink">테마 · 카드 이미지</h2>
        <p class="mt-1 text-sm text-ink-3">
          테마마다 뒷면과 앞면 카드를 따로 둡니다. 사용자가 '전체' 를 고르면 노출 중인 모든 카드에서
          뽑습니다.
        </p>
      </div>
      <button type="button" class="btn-primary text-sm" @click="openCreate">+ 테마 추가</button>
    </div>

    <div
      v-if="error"
      class="rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <p v-if="isLoading" class="py-16 text-center text-ink-3">불러오는 중…</p>
    <template v-else>
      <MemoryThemeCard
        v-for="theme in themes"
        :key="theme.id"
        v-model:selected-ids="selectedIds"
        :theme="theme"
        :back-url="theme.back_image_url"
        :images="imagesOf(theme.id)"
        @changed="load"
      />
      <MemoryThemeCard
        v-model:selected-ids="selectedIds"
        :theme="null"
        :back-url="defaultBack"
        :images="imagesOf(null)"
        @changed="load"
      />
    </template>

    <!-- 목록이 길어도 손이 닿도록 화면 아래에 붙여 둔다 -->
    <form
      v-if="selectedIds.length"
      class="sticky bottom-4 flex flex-wrap items-center gap-3 rounded-card border border-line bg-white p-4 shadow-modal"
      @submit.prevent="move"
    >
      <p class="text-sm font-medium text-ink" role="status">{{ selectedIds.length }}장 선택</p>
      <label for="memory-move-target" class="text-sm text-ink-2">옮길 테마</label>
      <select id="memory-move-target" v-model="target" class="input-base !w-48">
        <option v-for="theme in themes" :key="theme.id" :value="theme.id">
          {{ theme.name_ko }}
        </option>
        <option :value="null">테마 없음</option>
      </select>
      <button type="submit" class="btn-primary text-sm" :disabled="isMoving">옮기기</button>
      <button type="button" class="text-sm text-ink-3" @click="selectedIds = []">선택 해제</button>
    </form>
  </section>
</template>
