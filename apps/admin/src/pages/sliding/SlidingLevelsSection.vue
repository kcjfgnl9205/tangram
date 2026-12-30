<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  createLevel,
  deleteLevel,
  fetchLevels,
  toggleLevel,
} from '@/entities/sliding/api/sliding.api'
import { tilesOf } from '@/entities/sliding/lib'
import type { SlidingLevel } from '@/shared/types/types'
import { useConfirm } from '@/shared/modal'
import { useModalStore } from '@/shared/stores'
import SlidingRankingModal from './SlidingRankingModal.vue'

const confirm = useConfirm()
const modalStore = useModalStore()

// DB CHECK 와 같은 범위
const MIN_SIZE = 3
const MAX_SIZE = 8
const SIZES = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i)

const levels = ref<SlidingLevel[]>([])
const newSize = ref(4)
const isLoading = ref(false)
const error = ref<string | null>(null)

/** 저장을 눌러야 알게 되면 불편하므로 DB CHECK 와 같은 조건을 미리 본다 */
const invalidReason = computed(() =>
  levels.value.some((l) => l.size === newSize.value) ? '이미 등록된 판 크기입니다.' : null,
)

async function load() {
  isLoading.value = true
  const result = await fetchLevels()
  error.value = result.error ?? null
  levels.value = result.levels
  isLoading.value = false
}
onMounted(load)

const openRanking = (level: SlidingLevel) => modalStore.onOpen(SlidingRankingModal, { level })

async function add() {
  if (invalidReason.value) return
  error.value = null
  const result = await createLevel(newSize.value)
  if (result.error) {
    error.value = result.error
    return
  }
  await load()
}

async function toggle(level: SlidingLevel) {
  const next = !level.is_active
  const result = await toggleLevel(level.id, next)
  if (result.error) {
    error.value = result.error
    return
  }
  level.is_active = next
}

async function remove(level: SlidingLevel) {
  const ok = await confirm({
    title: `${level.size}×${level.size} 판을 삭제할까요?`,
    description: '이 판의 랭킹도 함께 삭제됩니다.',
    confirmText: '삭제',
    variant: 'danger',
  })
  if (!ok) return
  const result = await deleteLevel(level.id)
  if (result.error) {
    error.value = result.error
    return
  }
  await load()
}
</script>

<template>
  <section class="space-y-4">
    <h2 class="text-heading-md text-ink">판 크기 · 랭킹</h2>
    <p class="text-sm text-ink-3">
      사용자가 고를 수 있는 판 크기입니다. 그림이 정사각이라 판도 정사각({{ MIN_SIZE }}×{{
        MIN_SIZE
      }}
      ~ {{ MAX_SIZE }}×{{ MAX_SIZE }})으로만 둡니다. 칸이 커질수록 한 조각이 작아져 모바일에서는 6×6
      이 한계에 가깝습니다. 랭킹은 판 크기마다 하나이고, 그림이 날마다 바뀌어도 이어집니다.
    </p>

    <div
      v-if="error"
      class="p-3 bg-red-50 border border-red-200 rounded-control text-red-700 text-sm"
      role="alert"
    >
      {{ error }}
    </div>

    <form class="flex items-end gap-2 flex-wrap" @submit.prevent="add">
      <div>
        <label for="sliding-size" class="block text-sm font-medium text-ink-2 mb-1">
          판 크기
        </label>
        <select id="sliding-size" v-model.number="newSize" class="input-base !w-32">
          <option v-for="n in SIZES" :key="n" :value="n">{{ n }} × {{ n }}</option>
        </select>
      </div>
      <div class="pb-2 text-sm text-ink-3 tabular-nums">= 조각 {{ tilesOf(newSize) }}개</div>
      <button
        type="submit"
        class="px-4 py-2 text-sm font-medium text-white bg-primary rounded-control hover:bg-primary-hover disabled:opacity-50 transition-colors"
        :disabled="Boolean(invalidReason)"
      >
        + 추가
      </button>
    </form>

    <p v-if="invalidReason" class="text-sm text-amber-700" role="status">{{ invalidReason }}</p>

    <p v-if="isLoading" class="py-16 text-center text-ink-3">불러오는 중…</p>
    <p v-else-if="levels.length === 0" class="py-16 text-center text-ink-3">
      등록된 판이 없습니다.
    </p>

    <table v-else class="w-full border-collapse">
      <thead>
        <tr class="border-b border-line bg-surface-sub">
          <th scope="col" class="table-header text-left">판 크기</th>
          <th scope="col" class="table-header">조각 수</th>
          <th scope="col" class="table-header w-24">노출</th>
          <th scope="col" class="table-header w-28">랭킹</th>
          <th scope="col" class="table-header w-24">관리</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="level in levels"
          :key="level.id"
          class="border-b border-line"
          :class="level.is_active ? '' : 'opacity-50'"
        >
          <td class="table-cell font-medium tabular-nums">{{ level.size }} × {{ level.size }}</td>
          <td class="table-cell text-center tabular-nums">{{ tilesOf(level.size) }}개</td>
          <td class="table-cell text-center">
            <button
              type="button"
              class="text-sm font-medium"
              :class="level.is_active ? 'text-green-600' : 'text-ink-3'"
              :aria-pressed="level.is_active"
              @click="toggle(level)"
            >
              {{ level.is_active ? '노출 중' : '숨김' }}
            </button>
          </td>
          <td class="table-cell text-center">
            <button
              type="button"
              class="text-sm font-medium text-primary"
              :aria-label="`${level.size} × ${level.size} 랭킹`"
              @click="openRanking(level)"
            >
              보기
            </button>
          </td>
          <td class="table-cell text-center">
            <button class="btn-danger text-xs py-2" @click="remove(level)">삭제</button>
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
