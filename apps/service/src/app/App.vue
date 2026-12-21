<script setup lang="ts">
import { useRoute } from 'vue-router'
import { Header } from '@/widgets/header'
import { Footer } from '@/widgets/footer'
import { RouteNames } from '@/app/router/router-name'
import { Toast, Modal } from '@/shared/ui'

const route = useRoute()

// 푸터는 읽는 페이지(랜딩·소개·FAQ·문의)에만 둔다 — 게임 화면은 판이 한 화면에 들어가야 해서 뺀다
const FOOTER_ROUTES = new Set<unknown>([
  RouteNames.HOME,
  RouteNames.FAQ,
  RouteNames.CONTACT,
  RouteNames.GUIDE,
  RouteNames.GUIDE_TANGRAM,
  RouteNames.GUIDE_PENTOMINO,
  RouteNames.GUIDE_MEMORY,
  RouteNames.GUIDE_SEQUENCE,
  RouteNames.GUIDE_SLIDING,
  RouteNames.GUIDE_SUDOKU,
])
</script>

<template>
  <div class="flex flex-col w-full min-h-screen">
    <Header v-if="route.meta.header !== false" />
    <main id="main" class="flex-1 flex flex-col">
      <router-view></router-view>
    </main>
    <Footer v-if="FOOTER_ROUTES.has(route.name)" />
    <Modal />
    <Toast />
  </div>
</template>
