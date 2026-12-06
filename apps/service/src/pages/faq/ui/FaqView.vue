<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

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

const chipClass = (active: boolean) =>
  active
    ? 'bg-ink text-white'
    : 'bg-white text-ink hover:bg-sky-100'
</script>

<template>
  <div class="flex-1 bg-amber-50">
    <div class="w-full max-w-[760px] mx-auto px-5 pt-10 pb-20">
      <h1 class="text-display-md font-extrabold tracking-[-0.03em] text-ink">
        {{ t('faq.title') }}
      </h1>
      <p class="mt-3 text-body-lg text-ink-2">{{ t('faq.lead') }}</p>

      <div
        class="mt-8 flex flex-wrap gap-2"
        role="group"
        :aria-label="t('faq.categoryLabel')"
      >
        <button
          v-for="id in filters"
          :key="id"
          type="button"
          :aria-pressed="filter === id"
          class="min-h-11 cursor-pointer rounded-full border-2 border-ink px-5 text-body-md font-bold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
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
        <h2 :id="`faq-${section.id}`" class="mb-3 text-heading-sm font-bold text-ink">
          {{ t(`faq.category.${section.id}`) }}
        </h2>

        <div class="grid gap-3">
          <details
            v-for="key in section.keys"
            :key="key"
            class="group rounded-2xl border-2 border-ink bg-white"
          >
            <summary
              class="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-body-lg font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden"
            >
              {{ t(`faq.${section.id}.${key}.q`) }}
              <span
                class="shrink-0 text-heading-sm leading-none transition-transform duration-200 group-open:rotate-45"
                aria-hidden="true"
                >+</span
              >
            </summary>
            <p class="px-5 pb-5 text-body-md text-ink-2">
              {{ t(`faq.${section.id}.${key}.a`) }}
            </p>
          </details>
        </div>
      </section>
    </div>
  </div>
</template>
