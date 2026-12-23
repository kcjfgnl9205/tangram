<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

interface Props {
  to: RouteLocationRaw
  title: string
  description: string
  cta: string
  /** 그림 영역 배경색(Tailwind 클래스 통째로) */
  artClass: string
}
defineProps<Props>()
</script>

<template>
  <!-- 카드 전체가 눌리도록 링크의 ::after 를 카드 크기로 늘린다 -->
  <article
    class="group relative flex flex-col overflow-hidden rounded-panel border border-line bg-surface transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-[0_18px_40px_-22px_rgba(22,24,29,0.25)]"
  >
    <div class="grid place-items-center p-6" :class="artClass" aria-hidden="true">
      <slot name="art" />
    </div>

    <div class="flex flex-1 flex-col gap-2 border-t border-line p-5">
      <h4 class="text-heading-sm font-bold tracking-[-0.03em] text-ink">{{ title }}</h4>
      <p class="text-body-md text-ink-2">{{ description }}</p>

      <div class="mt-auto pt-4">
        <router-link
          :to="to"
          class="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-6 text-body-md font-semibold text-white transition-colors hover:bg-primary-hover after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {{ cta }}
        </router-link>
      </div>
    </div>
  </article>
</template>
