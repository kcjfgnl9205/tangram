<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { DIFFICULTY_LABEL, fetchLevels, toggleLevel, updateGivens, type SudokuLevel } from '@/entities/sudoku'

const levels = ref<SudokuLevel[]>([])
const isLoading = ref(false)
const error = ref<string | null>(null)
const saving = ref<number | null>(null)

async function load() {
  isLoading.value = true
  const result = await fetchLevels()
  error.value = result.error ?? null
  levels.value = result.levels
  isLoading.value = false
}
onMounted(load)

async function toggle(level: SudokuLevel) {
  const next = !level.is_active
  const result = await toggleLevel(level.id, next)
  if (result.error) {
    error.value = result.error
    return
  }
  level.is_active = next
}

async function saveGivens(level: SudokuLevel) {
  const cells = level.size * level.size
  if (level.givens_min < 1 || level.givens_max >= cells || level.givens_min > level.givens_max) {
    error.value = `주어진 칸 수는 1 이상 ${cells - 1} 이하이고, 최소 ≤ 최대여야 합니다.`
    return
  }
  error.value = null
  saving.value = level.id
  const result = await updateGivens(level.id, level.givens_min, level.givens_max)
  if (result.error) error.value = result.error
  saving.value = null
}
</script>

<template>
  <div class="space-y-4">
    <p class="text-sm text-gray-500">
      단계는 판 크기(4×4 · 6×6 · 9×9) × 난이도(쉬움 · 보통 · 어려움) 아홉 가지입니다. 추가·삭제는
      하지 않고 노출 여부와 칸 수만 조정합니다. <strong>주어진 칸 수가 곧 난이도</strong>입니다 — 적을수록 어렵습니다. 바꾸면 그
      뒤로 만들어지는 문제부터 적용되고, 이미 만든 문제는 그대로입니다.
    </p>

    <div
      v-if="error"
      class="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm"
      role="alert"
    >
      {{ error }}
    </div>

    <p v-if="isLoading" class="py-16 text-center text-gray-500">불러오는 중…</p>

    <table v-else class="w-full border-collapse">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50">
          <th scope="col" class="table-header text-left">단계</th>
          <th scope="col" class="table-header">난이도</th>
          <th scope="col" class="table-header">표기</th>
          <th scope="col" class="table-header">전체 칸</th>
          <th scope="col" class="table-header w-56">주어진 칸 수</th>
          <th scope="col" class="table-header w-24">노출</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="level in levels"
          :key="level.id"
          class="border-b border-gray-200"
          :class="level.is_active ? '' : 'opacity-50'"
        >
          <td class="table-cell font-medium tabular-nums">{{ level.size }} × {{ level.size }}</td>
          <td class="table-cell text-center text-sm">{{ DIFFICULTY_LABEL[level.difficulty] }}</td>
          <td class="table-cell text-center text-sm text-gray-600">
            {{ level.symbol_set === 'shape' ? '모양' : '숫자' }}
          </td>
          <td class="table-cell text-center tabular-nums">{{ level.size * level.size }}</td>
          <td class="table-cell">
            <div class="flex items-center justify-center gap-1.5">
              <label :for="`min-${level.id}`" class="sr-only">최소</label>
              <input
                :id="`min-${level.id}`"
                v-model.number="level.givens_min"
                type="number"
                min="1"
                class="input-base !w-16 text-center"
              />
              <span class="text-gray-400">~</span>
              <label :for="`max-${level.id}`" class="sr-only">최대</label>
              <input
                :id="`max-${level.id}`"
                v-model.number="level.givens_max"
                type="number"
                min="1"
                class="input-base !w-16 text-center"
              />
              <button
                type="button"
                class="px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
                :disabled="saving === level.id"
                @click="saveGivens(level)"
              >
                저장
              </button>
            </div>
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
        </tr>
      </tbody>
    </table>
  </div>
</template>
