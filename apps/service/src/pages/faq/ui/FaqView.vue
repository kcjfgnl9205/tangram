<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@/shared/ui'

const { t } = useI18n()

/**
 * 질문 목록. 문구는 locales 의 faq.<카테고리>.<키>.q|a 에 있다.
 * 게임이 늘면 여기에 카테고리 하나와 locales 항목을 추가한다.
 */
const SECTIONS = [
  { id: 'common', keys: ['signup', 'free', 'age', 'school'] },
  { id: 'tangram', keys: ['print', 'create', 'hint'] },
  { id: 'memory', keys: ['rank', 'nickname', 'time', 'category', 'difficulty'] },
] as const

type SectionId = (typeof SECTIONS)[number]['id']
type Filter = 'all' | SectionId

const filter = ref<Filter>('all')
const filters: Filter[] = ['all', ...SECTIONS.map((s) => s.id)]

// '전체' 는 카테고리 제목과 함께 묶어서, 하나를 고르면 그 카테고리만 보여 준다
const visible = computed(() =>
  filter.value === 'all' ? SECTIONS : SECTIONS.filter((s) => s.id === filter.value),
)

// 선택된 탭 하나만 채운다 — 도안 목록의 탭과 같은 규칙
const chipClass = (active: boolean) =>
  active ? 'bg-ink text-white' : 'text-ink-3 hover:text-ink hover:bg-surface-sub'
</script>

<template>
  <div class="w-full max-w-[760px] mx-auto px-5 pt-12 pb-20">
    <h1 class="text-heading-lg font-bold tracking-[-0.035em] text-ink">
      {{ t('faq.title') }}
    </h1>
    <p class="mt-2 text-body-md text-ink-3">{{ t('faq.lead') }}</p>

    <div class="mt-8 flex flex-wrap gap-1.5" role="group" :aria-label="t('faq.categoryLabel')">
      <button
        v-for="id in filters"
        :key="id"
        type="button"
        :aria-pressed="filter === id"
        class="inline-flex h-10 cursor-pointer items-center rounded-full px-4 text-body-md font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :class="chipClass(filter === id)"
        @click="filter = id"
      >
        {{ t(`faq.category.${id}`) }}
      </button>
    </div>

    <section
      v-for="section in visible"
      :key="section.id"
      class="mt-10"
      :aria-labelledby="`faq-${section.id}`"
    >
      <h2 :id="`faq-${section.id}`" class="mb-3 text-body-md font-bold text-primary">
        {{ t(`faq.category.${section.id}`) }}
      </h2>

      <div class="border-t border-line">
        <details v-for="key in section.keys" :key="key" class="group border-b border-line">
          <summary
            class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-body-md font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary [&::-webkit-details-marker]:hidden"
          >
            {{ t(`faq.${section.id}.${key}.q`) }}
            <Icon
              icon="plus-icon"
              class="w-4.5 h-4.5 shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-45"
            />
          </summary>
          <p class="pb-6 text-body-sm text-ink-2">{{ t(`faq.${section.id}.${key}.a`) }}</p>
        </details>
      </div>
    </section>
  </div>
</template>
