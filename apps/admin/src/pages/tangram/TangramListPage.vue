<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useModalStore } from '@/shared/stores/modal.store'
import { Pagination } from '@/shared/ui'
import { fetchTangrams, deleteTangram } from '@/entities/tangram/api/tangram.api'
import type { Tangram } from '@/shared/types/types'
import TangramEditModal from './TangramEditModal.vue'
import { getResourceUrl } from '@/shared/lib/storage'
import { useConfirm } from '@/shared/modal'
import { useToastStore } from '@/shared/stores'

const toast = useToastStore()

const confirm = useConfirm()

const tangrams = ref<Tangram[]>([])
const isLoading = ref(false)
const error = ref<string | null>(null)
const currentPage = ref(1)
const PAGE_SIZES = [12, 24, 48, 100] as const
const pageSize = ref<number>(PAGE_SIZES[0])
const totalTangrams = ref(0)
const totalPages = computed(() => Math.ceil(totalTangrams.value / pageSize.value))

type FilterId = 'all' | 'official' | 'community'
const FILTERS: { id: FilterId; label: string; official?: boolean }[] = [
  { id: 'all', label: '전체' },
  { id: 'official', label: '추천 도안', official: true },
  { id: 'community', label: '모두의 도안', official: false },
]
const filter = ref<FilterId>('all')
// 입력 중에는 조회하지 않고, 제출(Enter/버튼) 시점의 값으로만 조회한다
const searchInput = ref('')
const search = ref('')

// 선택은 지금 보이는 페이지 안에서만 유지한다 — 보이지 않는 행이 함께 지워지지 않도록 다시 조회할 때마다 비운다
const selectedIds = ref<number[]>([])
const isAllSelected = computed(
  () => tangrams.value.length > 0 && selectedIds.value.length === tangrams.value.length,
)
const isBulkDeleting = ref(false)

const toggleSelectAll = () => {
  selectedIds.value = isAllSelected.value ? [] : tangrams.value.map((t) => t.id)
}

const modalStore = useModalStore()

async function loadTangrams() {
  isLoading.value = true
  error.value = null
  selectedIds.value = []
  try {
    const official = FILTERS.find((f) => f.id === filter.value)?.official
    const result = await fetchTangrams(currentPage.value, pageSize.value, {
      official,
      search: search.value,
    })
    if (result.error) {
      error.value = result.error
    } else {
      console.log(result)
      tangrams.value = result.tangrams
      totalTangrams.value = result.total
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to load tangrams'
    console.error('loadTangrams error:', err)
  } finally {
    isLoading.value = false
  }
}

const handleEditClick = (tangram: Tangram) => {
  modalStore.onOpen(TangramEditModal, {
    tangram,
    onSuccess: () => {
      loadTangrams()
      modalStore.onClose()
    },
  })
}

const handleDeleteClick = async (id: number) => {
  const ok = await confirm({
    title: '이 칠교놀이를 삭제할까요?',
    description: 'R2 스토리지의 파일도 함께 삭제됩니다.',
    confirmText: '삭제',
    variant: 'danger',
  })
  if (!ok) return

  try {
    const result = await deleteTangram(id)
    if (result.error) {
      toast.add(`삭제 실패: ${result.error}`, 'error')
    } else {
      toast.add('삭제되었습니다', 'success')
      loadTangrams()
    }
  } catch (err) {
    console.error('handleDeleteClick error:', err)
    toast.add('삭제 중 오류가 발생했습니다', 'error')
  }
}

const handleBulkDelete = async () => {
  const ids = [...selectedIds.value]
  if (ids.length === 0) return
  const ok = await confirm({
    title: `선택한 ${ids.length}개를 삭제할까요?`,
    description: 'R2 스토리지의 파일도 함께 삭제됩니다.',
    confirmText: '모두 삭제',
    variant: 'danger',
  })
  if (!ok) return

  isBulkDeleting.value = true
  let failed = 0
  // 행마다 R2 삭제 + soft delete 를 하는 기존 deleteTangram 을 그대로 쓴다. 엣지 함수 동시 호출을 피하려고 순차 실행
  for (const id of ids) {
    const result = await deleteTangram(id).catch(() => ({ error: 'unknown' }))
    if (result.error) failed++
  }
  isBulkDeleting.value = false

  toast.add(
    failed
      ? `${ids.length - failed}개 삭제, ${failed}개 실패했습니다`
      : `${ids.length}개 삭제되었습니다`,
    failed ? 'warning' : 'success',
  )
  loadTangrams()
}

// 필터와 페이지를 한 번에 바꿔도 watch 가 한 틱에 묶여 한 번만 조회한다
const handleFilterChange = (id: FilterId) => {
  filter.value = id
  currentPage.value = 1
}

const handleSearch = () => {
  search.value = searchInput.value.trim()
  currentPage.value = 1
}

const handlePageSizeChange = () => {
  currentPage.value = 1
}

watch([currentPage, filter, search, pageSize], loadTangrams)
onMounted(loadTangrams)
</script>

<template>
  <div>
    <div class="mb-6">
      <h1 class="text-heading-lg text-ink mb-2">칠교놀이 관리</h1>
      <p class="text-body-md text-ink-2">칠교놀이 콘텐츠를 관리하고 편집합니다</p>
    </div>

    <!-- 검색 -->
    <form class="mb-4 flex gap-2" role="search" @submit.prevent="handleSearch">
      <label for="tangramSearch" class="sr-only">Key 또는 제목 검색</label>
      <input
        id="tangramSearch"
        v-model="searchInput"
        type="search"
        placeholder="Key 또는 제목으로 검색"
        class="input-base max-w-sm"
      />
      <button type="submit" class="btn-primary text-sm">검색</button>
    </form>

    <!-- 추천/모두의 도안 필터 + 선택 삭제 -->
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <div class="flex gap-2" role="group" aria-label="도안 구분 필터">
        <button
          v-for="f in FILTERS"
          :key="f.id"
          type="button"
          :aria-pressed="filter === f.id"
          class="rounded-control border px-3 py-1.5 text-sm font-medium transition-colors"
          :class="
            filter === f.id
              ? 'border-primary bg-primary text-white'
              : 'border-line-strong text-ink-2 hover:bg-surface-sub'
          "
          @click="handleFilterChange(f.id)"
        >
          {{ f.label }}
        </button>
      </div>
      <label for="tangramPageSize" class="sr-only">페이지당 개수</label>
      <select
        id="tangramPageSize"
        v-model.number="pageSize"
        class="input-base ml-auto w-auto text-sm"
        @change="handlePageSizeChange"
      >
        <option v-for="size in PAGE_SIZES" :key="size" :value="size">{{ size }}개씩 보기</option>
      </select>
      <button
        type="button"
        class="btn-danger text-sm"
        :disabled="selectedIds.length === 0 || isBulkDeleting"
        @click="handleBulkDelete"
      >
        {{ isBulkDeleting ? '삭제 중...' : `선택 삭제 (${selectedIds.length})` }}
      </button>
    </div>

    <!-- 에러 알림 -->
    <div
      v-if="error"
      class="mb-6 p-4 bg-red-50 border border-red-200 rounded-control text-red-700 text-sm"
    >
      {{ error }}
    </div>

    <!-- 로딩 상태 -->
    <div v-if="isLoading" class="text-center py-12">
      <div
        class="inline-flex h-8 w-8 animate-spin rounded-full border-4 border-line-strong border-t-blue-600 mb-4"
      ></div>
      <p class="text-ink-2">로딩 중...</p>
    </div>

    <!-- 테이블 -->
    <div
      v-else-if="tangrams.length > 0"
      class="overflow-hidden rounded-card border border-line bg-white"
    >
      <table class="min-w-full">
        <thead>
          <tr
            class="bg-surface-sub text-left text-xs font-semibold uppercase tracking-wider text-ink-2"
          >
            <th class="table-header w-10">
              <input
                type="checkbox"
                class="w-4 h-4 rounded border-line-strong cursor-pointer"
                aria-label="현재 페이지 전체 선택"
                :checked="isAllSelected"
                :indeterminate="selectedIds.length > 0 && !isAllSelected"
                :disabled="isBulkDeleting"
                @change="toggleSelectAll"
              />
            </th>
            <th class="table-header">썸네일</th>
            <th class="table-header">구분</th>
            <th class="table-header">Key / 제목</th>
            <th class="table-header">조회/다운로드</th>
            <th class="table-header">생성일</th>
            <th class="table-header">작업</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="tangram in tangrams"
            :key="tangram.id"
            class="border-b border-line hover:bg-surface-sub"
          >
            <td class="table-cell w-10">
              <input
                v-model="selectedIds"
                type="checkbox"
                class="w-4 h-4 rounded border-line-strong cursor-pointer"
                :value="tangram.id"
                :aria-label="`${tangram.key || tangram.title || tangram.id} 선택`"
                :disabled="isBulkDeleting"
              />
            </td>
            <td class="table-cell w-24 p-2">
              <div class="h-16 w-24 overflow-hidden rounded-control bg-surface-muted">
                <img
                  v-if="tangram.thumbnail_url"
                  :src="getResourceUrl(tangram.thumbnail_url)"
                  :alt="tangram.key ?? '칠교놀이 도안'"
                  class="h-full w-full object-cover"
                />
                <div v-else class="flex h-full items-center justify-center text-ink-3 text-xs">
                  없음
                </div>
              </div>
            </td>
            <td class="table-cell">
              <span
                class="inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap"
                :class="
                  tangram.is_official
                    ? 'bg-primary-soft text-primary-strong'
                    : 'bg-surface-muted text-ink-2'
                "
              >
                {{ tangram.is_official ? '추천' : '모두의' }}
              </span>
            </td>
            <td class="table-cell">
              <div class="text-sm font-medium text-ink truncate max-w-[180px]">
                {{ tangram.key || tangram.title || '-' }}
              </div>
              <div class="text-caption text-ink-3">{{ String(tangram.id).slice(0, 8) }}...</div>
            </td>

            <td class="table-cell text-sm text-ink-2">
              <div class="flex flex-col gap-1">
                <span>조회 {{ tangram.view_count }}</span>
                <span>다운 {{ tangram.download_count }}</span>
              </div>
            </td>
            <td class="table-cell text-sm text-ink-2">
              {{ new Date(tangram.created_at).toLocaleDateString('ko-KR') }}
            </td>
            <td class="table-cell py-3">
              <div class="flex flex gap-2">
                <button @click="handleEditClick(tangram)" class="btn-primary text-xs py-2">
                  수정
                </button>
                <button @click="handleDeleteClick(tangram.id)" class="btn-danger text-xs py-2">
                  삭제
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 빈 상태 -->
    <div v-else class="text-center py-12 bg-surface-sub border border-line rounded-control">
      <p class="text-ink-2">칠교놀이가 없습니다</p>
    </div>

    <div v-if="!isLoading && totalPages > 1" class="mt-6">
      <Pagination v-model:currentPage="currentPage" :totalPages="totalPages" />
    </div>
  </div>
</template>
