<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  createLevel,
  deleteLevel,
  fetchCardImages,
  fetchLevels,
  toggleLevel,
} from '@/entities/memory/api/memory.api'
import { pairsOf } from '@/entities/memory/lib'
import type { MemoryLevel } from '@/shared/types/types'

// DB CHECK 와 같은 범위 — 짝수만, 2~10
const SIZE_OPTIONS = [2, 4, 6, 8, 10]

const levels = ref<MemoryLevel[]>([])
const imageCount = ref(0)
const newSize = ref(4)
const isLoading = ref(false)
const error = ref<string | null>(null)

const availableSizes = computed(() =>
  SIZE_OPTIONS.filter((n) => !levels.value.some((l) => l.size === n)),
)

async function load() {
  isLoading.value = true
  const [lv, imgs] = await Promise.all([fetchLevels(), fetchCardImages()])
  error.value = lv.error ?? imgs.error ?? null
  levels.value = lv.levels
  imageCount.value = imgs.images.filter((i) => i.is_active).length
  const first = availableSizes.value[0]
  if (first && !availableSizes.value.includes(newSize.value)) newSize.value = first
  isLoading.value = false
}
onMounted(load)

async function add() {
  error.value = null
  const result = await createLevel(newSize.value)
  if (result.error) {
    error.value = result.error
    return
  }
  await load()
}

async function toggle(level: MemoryLevel) {
  const next = !level.is_active
  const result = await toggleLevel(level.id, next)
  if (result.error) {
    error.value = result.error
    return
  }
  level.is_active = next
}

async function remove(level: MemoryLevel) {
  if (!confirm(`${level.size}×${level.size} 난이도를 삭제하시겠습니까?\n이 난이도의 랭킹도 함께 삭제됩니다.`))
    return
  const result = await deleteLevel(level.id)
  if (result.error) {
    error.value = result.error
    return
  }
  await load()
}
</script>

<template>
  <div class="space-y-4">
    <p class="text-sm text-gray-500">
      n×n 의 한 변 칸 수를 짝수(2~10)로 등록합니다. 이미지가 부족한 난이도는 사용자 화면에서
      선택할 수 없습니다.
    </p>

    <div
      v-if="error"
      class="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm"
      role="alert"
    >
      {{ error }}
    </div>

    <form class="flex items-end gap-2" @submit.prevent="add">
      <div>
        <label for="memory-size" class="block text-sm font-medium text-gray-700 mb-1">
          새 난이도
        </label>
        <select
          id="memory-size"
          v-model.number="newSize"
          class="input-base"
          :disabled="availableSizes.length === 0"
        >
          <option v-for="n in availableSizes" :key="n" :value="n">{{ n }} × {{ n }}</option>
        </select>
      </div>
      <button
        type="submit"
        class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        :disabled="availableSizes.length === 0"
      >
        + 추가
      </button>
    </form>

    <p v-if="isLoading" class="py-16 text-center text-gray-500">불러오는 중…</p>
    <p v-else-if="levels.length === 0" class="py-16 text-center text-gray-500">
      등록된 난이도가 없습니다.
    </p>

    <table v-else class="w-full border-collapse">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50">
          <th scope="col" class="table-header text-left">난이도</th>
          <th scope="col" class="table-header">필요한 이미지</th>
          <th scope="col" class="table-header w-24">노출</th>
          <th scope="col" class="table-header w-24">관리</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="level in levels"
          :key="level.id"
          class="border-b border-gray-200"
          :class="level.is_active ? '' : 'opacity-50'"
        >
          <td class="table-cell font-medium">{{ level.size }} × {{ level.size }}</td>
          <td class="table-cell text-center tabular-nums">
            {{ pairsOf(level.size) }}장
            <span
              v-if="pairsOf(level.size) > imageCount"
              class="ml-1 text-xs text-amber-600"
              role="status"
            >
              (현재 {{ imageCount }}장 — 부족)
            </span>
          </td>
          <td class="table-cell text-center">
            <button
              type="button"
              class="text-sm font-medium"
              :class="level.is_active ? 'text-green-600' : 'text-gray-400'"
              :aria-pressed="level.is_active"
              @click="toggle(level)"
            >
              {{ level.is_active ? '노출 중' : '숨김' }}
            </button>
          </td>
          <td class="table-cell text-center">
            <button class="btn-danger text-xs py-2" @click="remove(level)">삭제</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
