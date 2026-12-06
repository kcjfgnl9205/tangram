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
    class="group relative flex flex-col overflow-hidden rounded-3xl border-2 border-ink bg-white shadow-[0_5px_0_var(--color-ink)] transition-transform duration-150 hover:-translate-y-1 has-[a:active]:translate-y-0.5"
  >
    <div class="grid place-items-center border-b-2 border-ink p-6" :class="artClass" aria-hidden="true">
      <slot name="art" />
    </div>

    <div class="flex flex-1 flex-col gap-2 p-6">
      <h3 class="text-heading-md font-extrabold tracking-[-0.03em] text-ink">{{ title }}</h3>
      <p class="text-body-md text-ink-2">{{ description }}</p>

      <div class="mt-auto pt-4">
        <router-link
          :to="to"
          class="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-ink bg-tan-3 px-7 text-body-lg font-extrabold text-ink shadow-[0_4px_0_var(--color-ink)] after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          {{ cta }}
        </router-link>
      </div>
    </div>
  </article>
</template>
