<script setup lang="ts">
import { onMounted, ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  fetchPentominoCounts,
  fetchPentominoList,
  type PentominoListFilter,
} from '@/entities/pentomino'
import { Card } from '@/widgets/tangram-card'
import { useInfiniteScroll } from '@/shared/composables'
import { Button, Icon, Loading } from '@/shared/ui'
import { canCreatePentominoToday, DAILY_CREATE_LIMIT } from '@/shared/lib'
import { useToastStore } from '@/shared/stores/toast.store'
import { RouteNames } from '@/app/router/router-name'
import type { Pentomino } from '@/shared/types'

const router = useRouter()
const route = useRoute()
const { t } = useI18n()
const toast = useToastStore()

type TabId = 'official' | 'community'
type LevelId = 'all' | 'easy' | 'normal' | 'hard'

const TABS = ['official', 'community'] as const
const LEVELS = ['all', 'easy', 'normal', 'hard'] as const
const LEVEL_RANGE: Record<Exclude<LevelId, 'all'>, [number, number]> = {
  easy: [1, 2],
  normal: [3, 3],
  hard: [4, 5],
}

/** 쿼리값이 허용 목록에 있을 때만 쓴다 — 주소창은 사용자가 고칠 수 있다 */
const fromQuery = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
  const raw = route.query[key]
  const value = Array.isArray(raw) ? raw[0] : raw
  return allowed.includes(value as T) ? (value as T) : fallback
}

const tab = ref<TabId>(fromQuery('tab', TABS, 'official'))
const level = ref<LevelId>(fromQuery('level', LEVELS, 'all'))

// 새로고침해도 보던 화면이 유지되도록 주소에 적어 둔다. 기본값은 생략한다
watch(
  [tab, level],
  () => {
    const query: Record<string, string> = {}
    if (tab.value !== 'official') query.tab = tab.value
    if (level.value !== 'all') query.level = level.value
    router.replace({ query })
  },
  { immediate: true },
)

const sharedFilter = computed<Omit<PentominoListFilter, 'official'>>(() => ({
  difficulty: level.value === 'all' ? undefined : LEVEL_RANGE[level.value],
}))

const filter = computed<PentominoListFilter>(() => ({
  official: tab.value === 'official',
  ...sharedFilter.value,
}))

const counts = ref<{ official: number; community: number } | null>(null)

const loadCounts = async () => {
  try {
    counts.value = await fetchPentominoCounts(sharedFilter.value)
  } catch (e) {
    // 개수는 보조 정보다. 실패해도 목록은 그대로 보여준다
    console.warn('탭 개수 조회 실패:', e)
    counts.value = null
  }
}

watch(sharedFilter, loadCounts, { immediate: true })

const { items, loading, hasMore, sentinelEl, load, reset } = useInfiniteScroll<Pentomino>({
  fetchFn: (page, limit) => fetchPentominoList(page, limit, filter.value),
  limit: 20,
})

onMounted(load)

watch(filter, () => {
  reset()
  load()
})

// GA 이벤트는 아직 붙이지 않는다 — puzzle_* 이벤트가 tangram_id 를 쓰고 있어서
// 그대로 쓰면 칠교 퍼널 수치가 섞인다. 펜토미노용 파라미터를 따로 정한 뒤에 붙인다
const goPlayground = () => {
  if (!canCreatePentominoToday()) {
    toast.add(t('pentomino.playground.save.limitReached', { limit: DAILY_CREATE_LIMIT }), 'error')
    return
  }
  router.push({ name: RouteNames.PENTOMINO_CREATE })
}

const handleCardClick = (item: Pentomino) => {
  router.push({ name: RouteNames.PENTOMINO_DETAIL, params: { id: item.id } })
}
</script>

<template>
  <div class="mx-auto w-full max-w-[1120px] px-5 pb-16">
    <!-- 탭이 제목 역할을 대신하지만 h1 이 사라지면 SEO·스크린리더가 손해를 본다 -->
    <h1 class="sr-only">{{ t('pentomino.list.title') }}</h1>

    <div class="flex flex-wrap items-center justify-between gap-4 pt-8 pb-5">
      <div class="flex gap-1.5" role="tablist" :aria-label="t('pentomino.list.tabsLabel')">
        <button
          v-for="id in TABS"
          :key="id"
          type="button"
          role="tab"
          :aria-selected="tab === id"
          class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-body-lg font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :class="
            tab === id ? 'bg-ink text-white' : 'text-ink-3 hover:bg-surface-sub hover:text-ink'
          "
          @click="tab = id"
        >
          {{ t(`pentomino.list.tab.${id}`) }}
          <span
            v-if="counts"
            class="text-body-sm font-semibold tabular-nums"
            :class="tab === id ? 'text-white/70' : 'text-ink-3'"
          >
            {{ counts[id] }}
          </span>
        </button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line pb-5">
      <div
        class="flex flex-wrap items-center gap-1.5"
        role="group"
        :aria-label="t('pentomino.list.levelLabel')"
      >
        <button
          v-for="id in LEVELS"
          :key="id"
          type="button"
          :aria-pressed="level === id"
          class="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-body-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :class="
            level === id
              ? 'border-ink bg-surface-sub font-semibold text-ink'
              : 'border-line bg-surface font-medium text-ink-2 hover:border-line-strong'
          "
          @click="level = id"
        >
          <Icon v-if="id !== 'all'" :icon="`level-${id}-icon`" class="h-3.5 w-3.5" />
          {{ t(`tangram.level.${id}`) }}
        </button>
      </div>

      <!-- 만든 도안은 '모두의 도안' 으로 들어가므로 그 탭에서만 보여준다 (칠교와 같다) -->
      <div class="ml-auto flex items-center gap-2">
        <Button v-if="tab === 'community'" variant="btn-blue" size="sm" @click="goPlayground">
          <Icon icon="plus-icon" class="h-4 w-4" />
          {{ t('pentomino.list.create') }}
        </Button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3.5 pt-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      <!-- 펜토미노는 인쇄가 없다 — 카드는 칠교와 같은 것을 쓴다 -->
      <Card
        v-for="item of items"
        :key="item.id"
        :item="item"
        :printable="false"
        @click="handleCardClick(item)"
      />
    </div>

    <p v-if="!loading && items.length === 0" class="py-20 text-center text-body-md text-ink-3">
      {{ t('pentomino.list.empty') }}
    </p>

    <!-- 센티널: 뷰포트 진입 시 다음 페이지 로드 -->
    <div v-if="hasMore" ref="sentinelEl" class="flex h-16 w-full items-center justify-center">
      <Loading v-if="loading" />
    </div>
  </div>
</template>
