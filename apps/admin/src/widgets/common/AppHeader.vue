<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { NavLink } from '@/shared/config/navigation'
import { ROUTE_NAME } from '@/shared/config/routes'
import { useAuthStore } from '@/shared/stores/auth.store'

interface Props {
  activeNav?: NavLink
}
defineProps<Props>()

const authStore = useAuthStore()
const router = useRouter()

function handleLogout() {
  authStore.logout()
  router.push({ name: ROUTE_NAME.LOGIN })
}
</script>

<template>
  <header class="flex shrink-0 items-center h-16 px-8 bg-surface border-b border-line">
    <div v-if="activeNav && !('divider' in activeNav)" class="flex items-center gap-2">
      <p class="text-sm font-medium text-ink-3">{{ activeNav.label }}</p>
    </div>

    <!-- 유저 정보 -->
    <div class="ml-auto flex items-center gap-4">
      <div class="text-right text-sm">
        <p class="font-medium text-ink">{{ authStore.user?.email }}</p>
        <p class="text-ink-3 text-xs">{{ authStore.isAdmin ? '관리자' : '사용자' }}</p>
      </div>

      <button
        @click="handleLogout"
        class="rounded-control border border-line px-3.5 py-1.5 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-sub"
      >
        로그아웃
      </button>
    </div>
  </header>
</template>
