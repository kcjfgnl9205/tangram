<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  createLevel,
  deleteLevel,
  fetchLevels,
  toggleLevel,
} from '@/entities/memory/api/memory.api'
import { pairsOf } from '@/entities/memory/lib'
import type { MemoryLevel } from '@/shared/types/types'
import { useConfirm } from '@/shared/modal'
import { useModalStore } from '@/shared/stores'
import MemoryRankingModal from './MemoryRankingModal.vue'

interface Props {
  /** 노출 중인 카드 이미지 수. 아직 못 받았으면 null — 이때는 부족 여부를 말하지 않는다 */
  imageCount: number | null
}
const props = defineProps<Props>()

const confirm = useConfirm()
const modalStore = useModalStore()

// DB CHECK 와 같은 범위
const MIN_SIDE = 2
const MAX_SIDE = 10
const SIDES = Array.from({ length: MAX_SIDE - MIN_SIDE + 1 }, (_, i) => MIN_SIDE + i)

const levels = ref<MemoryLevel[]>([])
const newRow = ref(4)
const newCol = ref(4)
const isLoading = ref(false)
const error = ref<string | null>(null)

const cellCount = computed(() => newRow.value * newCol.value)

/** 저장 전에 DB CHECK 와 같은 조건을 미리 본다 — 저장을 눌러야 알게 되면 불편하다 */
const invalidReason = computed(() => {
  // 칸 수가 홀수면 카드가 짝지어지지 않는다 (예: 3×3 = 9장)
  if (cellCount.value % 2 !== 0)
    return '전체 칸 수가 짝수여야 합니다. 가로나 세로 중 하나를 짝수로 바꿔 주세요.'
  if (levels.value.some((l) => l.row_count === newRow.value && l.col_count === newCol.value)) {
    return '이미 등록된 판 크기입니다.'
  }
  return null
})

async function load() {
  isLoading.value = true
  const result = await fetchLevels()
  error.value = result.error ?? null
  levels.value = result.levels
  isLoading.value = false
}
onMounted(load)

const isShort = (level: MemoryLevel) =>
  props.imageCount !== null && pairsOf(level.row_count, level.col_count) > props.imageCount

const openRanking = (level: MemoryLevel) => modalStore.onOpen(MemoryRankingModal, { level })

async function add() {
  if (invalidReason.value) return
  error.value = null
  const result = await createLevel(newRow.value, newCol.value)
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
  const label = `${level.row_count}×${level.col_count}`
  const ok = await confirm({
    title: `${label} 판을 삭제할까요?`,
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
      사용자 화면에 보이는 판 목록입니다. 가로·세로를 각각 {{ MIN_SIDE }}~{{ MAX_SIDE }} 로
      등록하며, 가로와 세로가 달라도 됩니다(예: 3 × 4). 카드가 짝을 이뤄야 하므로 전체 칸 수는
      짝수여야 합니다. 이미지가 부족한 판은 사용자 화면에서 선택할 수 없습니다.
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
        <label for="memory-row" class="block text-sm font-medium text-ink-2 mb-1">세로</label>
        <select id="memory-row" v-model.number="newRow" class="input-base !w-24">
          <option v-for="n in SIDES" :key="n" :value="n">{{ n }}</option>
        </select>
      </div>
      <span class="pb-2 text-ink-3">×</span>
      <div>
        <label for="memory-col" class="block text-sm font-medium text-ink-2 mb-1">가로</label>
        <select id="memory-col" v-model.number="newCol" class="input-base !w-24">
          <option v-for="n in SIDES" :key="n" :value="n">{{ n }}</option>
        </select>
      </div>
      <div class="pb-2 text-sm text-ink-3 tabular-nums">
        = 카드 {{ cellCount }}장 · 이미지 {{ cellCount / 2 }}장 필요
      </div>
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
          <th scope="col" class="table-header text-left">판 크기 (세로 × 가로)</th>
          <th scope="col" class="table-header">필요한 이미지</th>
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
          <td class="table-cell font-medium tabular-nums">
            {{ level.row_count }} × {{ level.col_count }}
          </td>
          <td class="table-cell text-center tabular-nums">
            {{ pairsOf(level.row_count, level.col_count) }}장
            <span v-if="isShort(level)" class="ml-1 text-xs text-amber-600" role="status">
              (현재 {{ imageCount }}장 — 부족)
            </span>
          </td>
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
              :aria-label="`${level.row_count} × ${level.col_count} 랭킹`"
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
