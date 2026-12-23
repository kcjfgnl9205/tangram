<script setup lang="ts">
import { useAuthStore } from '@/shared/stores/auth.store'

const authStore = useAuthStore()
</script>

<template>
  <div>
    <h1 class="text-heading-lg text-ink mb-2">대시보드에 오신 것을 환영합니다</h1>
    <p class="text-body-lg text-ink-2 mb-8">{{ authStore.user?.email }}로 로그인했습니다</p>

    <!-- 요약 카드 -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
      <div class="bg-white border border-line rounded-card p-6">
        <div class="text-caption mb-2">사용자 수</div>
        <div class="text-display-sm text-primary font-bold">-</div>
        <p class="text-body-sm text-ink-3 mt-2">데이터 로드 중</p>
      </div>

      <div class="bg-white border border-line rounded-card p-6">
        <div class="text-caption mb-2">칠교놀이 총 개수</div>
        <div class="text-display-sm text-primary font-bold">-</div>
        <p class="text-body-sm text-ink-3 mt-2">데이터 로드 중</p>
      </div>

      <div class="bg-white border border-line rounded-card p-6">
        <div class="text-caption mb-2">답변 대기 중</div>
        <div class="text-display-sm text-warning font-bold">-</div>
        <p class="text-body-sm text-ink-3 mt-2">문의사항</p>
      </div>

      <div class="bg-white border border-line rounded-card p-6">
        <div class="text-caption mb-2">총 조회수</div>
        <div class="text-display-sm text-success font-bold">-</div>
        <p class="text-body-sm text-ink-3 mt-2">데이터 로드 중</p>
      </div>
    </div>

    <!-- 알림 -->
    <div class="mt-8 p-6 bg-primary-soft border border-primary/25 rounded-card">
      <h3 class="text-heading-sm text-primary-strong mb-2">🚀 시작하기</h3>
      <p class="text-body-md text-primary-strong">
        왼쪽 사이드바에서 메뉴를 선택하여 관리 페이지로 이동할 수 있습니다.
      </p>
    </div>
  </div>
</template>
