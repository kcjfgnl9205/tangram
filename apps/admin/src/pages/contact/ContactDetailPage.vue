<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ROUTE_NAME } from '@/shared/config/routes'
import {
  fetchContactById,
  updateContactStatus,
  type Contact,
} from '@/entities/contact/api/contact.api'
import { CONTACT_STATUS, CONTACT_STATUS_LABEL } from '@/shared/types/types'
import { useToastStore } from '@/shared/stores'

const toast = useToastStore()

const route = useRoute()
const router = useRouter()

const contact = ref<Contact | null>(null)
const isLoading = ref(false)
const error = ref<string | null>(null)
const selectedStatus = ref<number>(CONTACT_STATUS.REQUEST)
const isUpdating = ref(false)

const statusLabel = (status: number): string =>
  CONTACT_STATUS_LABEL[status] ?? `알 수 없음(${status})`

const statusColor = (status: number): string =>
  status === CONTACT_STATUS.COMPLETED
    ? 'bg-green-100 text-green-800'
    : 'bg-yellow-100 text-yellow-800'

async function loadContact() {
  const id = Number(route.params.id)
  isLoading.value = true
  error.value = null
  try {
    const result = await fetchContactById(id)
    if (result.error) {
      error.value = result.error
    } else if (result.contact) {
      contact.value = result.contact
      selectedStatus.value = result.contact.status
    } else {
      error.value = '문의사항을 찾을 수 없습니다'
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to load contact'
    console.error('loadContact error:', err)
  } finally {
    isLoading.value = false
  }
}

const handleStatusUpdate = async () => {
  if (!contact.value) return

  isUpdating.value = true
  try {
    const result = await updateContactStatus(contact.value.id, selectedStatus.value)
    if (result.error) {
      toast.add(`업데이트 실패: ${result.error}`, 'error')
    } else {
      toast.add('상태가 업데이트되었습니다', 'success')
      loadContact()
    }
  } catch (err) {
    console.error('handleStatusUpdate error:', err)
    toast.add('업데이트 중 오류가 발생했습니다', 'error')
  } finally {
    isUpdating.value = false
  }
}

const handleGoBack = () => {
  router.push({ name: ROUTE_NAME.CONTACTS })
}

onMounted(loadContact)
</script>

<template>
  <div>
    <!-- 헤더 -->
    <div class="mb-6 flex items-center justify-between">
      <div>
        <button
          @click="handleGoBack"
          class="mb-4 inline-flex items-center gap-2 text-primary hover:text-primary-strong font-medium text-sm transition-colors"
        >
          ← 목록으로 돌아가기
        </button>
        <h1 class="text-heading-lg text-ink">문의사항 상세</h1>
      </div>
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

    <!-- 상세 내용 -->
    <div v-else-if="contact" class="bg-white border border-line rounded-control p-8">
      <!-- 상단 정보 -->
      <div class="grid grid-cols-2 gap-6 mb-8 pb-8 border-b border-line">
        <div>
          <p class="text-caption mb-1">이메일</p>
          <p class="text-heading-sm text-ink">{{ contact.email }}</p>
        </div>
        <div>
          <p class="text-caption mb-1">작성 날짜</p>
          <p class="text-heading-sm text-ink">
            {{
              new Date(contact.created_at).toLocaleDateString('ko-KR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })
            }}
          </p>
        </div>
      </div>

      <!-- 제목 -->
      <div class="mb-8">
        <p class="text-caption mb-2">제목</p>
        <h2 class="text-heading-lg text-ink">{{ contact.title }}</h2>
      </div>

      <!-- 내용 -->
      <div class="mb-8">
        <p class="text-caption mb-3">내용</p>
        <div
          class="p-4 bg-surface-sub rounded-control border border-line text-body-md text-ink-2 whitespace-pre-wrap"
        >
          {{ contact.contents }}
        </div>
      </div>

      <!-- 상태 관리 -->
      <div class="pt-8 border-t border-line">
        <p class="text-caption mb-3">상태 관리</p>
        <div class="flex items-center gap-4">
          <select v-model="selectedStatus" class="input-base max-w-xs" :disabled="isUpdating">
            <option :value="CONTACT_STATUS.REQUEST">신청</option>
            <option :value="CONTACT_STATUS.COMPLETED">답변 완료</option>
          </select>
          <button
            @click="handleStatusUpdate"
            :disabled="isUpdating || selectedStatus === contact.status"
            class="btn-primary"
          >
            {{ isUpdating ? '업데이트 중...' : '상태 업데이트' }}
          </button>
          <span
            :class="[
              'text-xs font-semibold px-3 py-1 rounded-control',
              statusColor(selectedStatus),
            ]"
          >
            {{ statusLabel(selectedStatus) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
