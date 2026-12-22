<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import {
  clearRankings,
  deleteRanking,
  fetchLevels,
  fetchRankings,
} from '@/entities/sliding/api/sliding.api'
import { formatElapsed, slidingImageSrc } from '@/entities/sliding/lib'
import type { SlidingImage, SlidingLevel, SlidingRanking } from '@/shared/types/types'

/**
 * 한 그림의 랭킹.
 *
 * 랭킹은 **그림 × 판 크기**마다 따로 센다 — 그림에 따라 난이도가 크게 달라
 * 한 표에 섞을 수 없다. 그래서 목록을 떠나지 않고 그 그림 자리에서 연다.
 */
interface Props {
  image: SlidingImage
}
const props = defineProps<Props>()
const emit = defineEmits<{ close: [] }>()

const levels = ref<SlidingLevel[]>([])
const levelId = ref<number | null>(null)
const rankings = ref<SlidingRanking[]>([])
const isLoading = ref(true)
const error = ref<string | null>(null)

async function loadRankings() {
  if (levelId.value === null) return
  isLoading.value = true
  const result = await fetchRankings(props.image.id, levelId.value)
  error.value = result.error ?? null
  rankings.value = result.rankings
  isLoading.value = false
}

onMounted(async () => {
  const result = await fetchLevels()
  if (result.error) error.value = result.error
  levels.value = result.levels
  levelId.value = result.levels[0]?.id ?? null
  if (levelId.value === null) isLoading.value = false
})

watch(levelId, loadRankings)

async function remove(row: SlidingRanking) {
  if (!confirm(`'${row.nickname}' 기록을 삭제하시겠습니까?`)) return
  const result = await deleteRanking(row.id)
  if (result.error) {
    error.value = result.error
    return
  }
  await loadRankings()
}

async function clearAll() {
  if (levelId.value === null) return
  if (!confirm('이 그림·판 크기의 랭킹을 모두 삭제하시겠습니까? 되돌릴 수 없습니다.')) return
  const result = await clearRankings(props.image.id, levelId.value)
  if (result.error) {
    error.value = result.error
    return
  }
  await loadRankings()
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    @click.self="emit('close')"
  >
    <div
      class="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sliding-image-ranking-title"
    >
      <div class="flex items-center gap-3 border-b border-gray-200 px-5 py-4">
        <img
          :src="slidingImageSrc(image.thumbnail_url)"
          alt=""
          class="h-10 w-10 shrink-0 rounded object-cover"
        />
        <div class="min-w-0 flex-1">
          <h3
            id="sliding-image-ranking-title"
            class="truncate text-base font-semibold text-gray-900"
          >
            #{{ image.id }} 랭킹
          </h3>
          <p v-if="image.author" class="truncate text-xs text-gray-500">{{ image.author }}</p>
        </div>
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

        <p v-if="levels.length === 0" class="py-12 text-center text-gray-500">
          먼저 '판 크기' 탭을 채우세요.
        </p>

        <template v-else>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex gap-1" role="tablist" aria-label="판 크기">
              <button
                v-for="l in levels"
                :key="l.id"
                type="button"
                role="tab"
                :aria-selected="levelId === l.id"
                class="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
                :class="
                  levelId === l.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                "
                @click="levelId = l.id"
              >
                {{ l.size }} × {{ l.size }}
              </button>
            </div>
            <button
              type="button"
              class="btn-danger btn-small disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="rankings.length === 0"
              @click="clearAll"
            >
              이 판 크기 전체 삭제
            </button>
          </div>

          <p v-if="isLoading" class="py-12 text-center text-gray-500">불러오는 중…</p>
          <p v-else-if="rankings.length === 0" class="py-12 text-center text-gray-500">
            등록된 기록이 없습니다.
          </p>

          <table v-else class="mt-3 w-full border-collapse">
            <thead>
              <tr class="border-b border-gray-200 bg-gray-50">
                <th scope="col" class="table-header w-14">순위</th>
                <th scope="col" class="table-header text-left">닉네임</th>
                <th scope="col" class="table-header">시간</th>
                <th scope="col" class="table-header">이동</th>
                <th scope="col" class="table-header">등록일</th>
                <th scope="col" class="table-header w-20">관리</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, i) in rankings" :key="row.id" class="border-b border-gray-200">
                <td class="table-cell text-center tabular-nums">{{ i + 1 }}</td>
                <td class="table-cell font-medium">{{ row.nickname }}</td>
                <td class="table-cell text-center tabular-nums">
                  {{ formatElapsed(row.elapsed_ms) }}
                </td>
                <td class="table-cell text-center tabular-nums">{{ row.moves }}</td>
                <td class="table-cell text-center text-xs text-gray-500">
                  {{ new Date(row.created_at).toLocaleDateString('ko-KR') }}
                </td>
                <td class="table-cell text-center">
                  <button type="button" class="btn-danger btn-small" @click="remove(row)">
                    삭제
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </template>
      </div>

      <p class="border-t border-gray-200 px-5 py-3 text-xs text-gray-500">
        상위 10위까지만 보관됩니다. 기록은 '오늘의 이미지' 로 푼 것만 올라갑니다.
      </p>
    </div>
  </div>
</template>
