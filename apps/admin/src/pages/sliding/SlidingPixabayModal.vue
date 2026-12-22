<script setup lang="ts">
import { ref } from 'vue'
import { searchPixabay, type PixabayHit } from '@/entities/sliding/api/sliding.api'
import { MIN_SOURCE } from '@/shared/lib/squareImage'

/**
 * Pixabay 에서 그림을 골라 오는 창.
 *
 * 받아 오기·자르기·올리기는 **부모가 한다** — 그림 탭에 이미 도는 업로드 경로가
 * 있어서 여기서는 "무엇을 가져올지" 만 정한다.
 */
const emit = defineEmits<{ close: []; pick: [hits: PixabayHit[]] }>()

const query = ref('')
const hits = ref<PixabayHit[]>([])
const total = ref(0)
const page = ref(1)
const loading = ref(false)
const error = ref<string | null>(null)
const chosen = ref<Set<string>>(new Set())

async function run(next = 1) {
  if (!query.value.trim()) return
  loading.value = true
  error.value = null
  const result = await searchPixabay(query.value.trim(), next)
  loading.value = false
  if (result.error) {
    error.value = result.error
    return
  }
  page.value = next
  total.value = result.total
  // 자르고 나면 짧은 변이 기준이라, 애초에 작은 사진은 보여 주지 않는다
  hits.value = result.hits.filter((h) => Math.min(h.width, h.height) >= MIN_SOURCE)
}

function toggle(hit: PixabayHit) {
  const next = new Set(chosen.value)
  if (next.has(hit.id)) next.delete(hit.id)
  else next.add(hit.id)
  chosen.value = next
}

function confirm() {
  const picked = hits.value.filter((h) => chosen.value.has(h.id))
  if (picked.length) emit('pick', picked)
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div class="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-xl bg-white shadow-xl">
      <div class="flex items-center justify-between border-b border-gray-200 px-5 py-4">
        <h2 class="text-base font-semibold text-gray-900">Pixabay 에서 가져오기</h2>
        <button type="button" class="text-sm text-gray-500" @click="emit('close')">닫기</button>
      </div>

      <div class="border-b border-gray-200 px-5 py-4">
        <div class="flex gap-2">
          <input
            v-model="query"
            type="text"
            placeholder="강아지, 풍경, 음식 …"
            class="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            @keydown.enter="run(1)"
          />
          <button
            type="button"
            class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            :disabled="loading || !query.trim()"
            @click="run(1)"
          >
            {{ loading ? '찾는 중…' : '검색' }}
          </button>
        </div>
        <!-- 약관과 아이들 둘 다를 위해 한 줄 띄운다 -->
        <p class="mt-2 text-xs text-gray-500">
          사람이 알아볼 수 있는 사진은 피하세요. 풍경·동물·음식이 안전합니다.
          {{ MIN_SOURCE }}px 보다 작은 사진은 목록에서 빠집니다.
        </p>
      </div>

      <p v-if="error" class="px-5 py-3 text-sm text-red-600">{{ error }}</p>

      <div class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <p v-if="!loading && hits.length === 0" class="py-10 text-center text-sm text-gray-400">
          검색어를 넣고 찾아보세요.
        </p>

        <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            v-for="hit in hits"
            :key="hit.id"
            type="button"
            class="relative overflow-hidden rounded-lg border-2 transition-colors"
            :class="chosen.has(hit.id) ? 'border-blue-600' : 'border-transparent'"
            @click="toggle(hit)"
          >
            <img :src="hit.preview" :alt="hit.author" class="aspect-square w-full object-cover" />
            <span
              class="absolute inset-x-0 bottom-0 truncate bg-black/50 px-1.5 py-0.5 text-left text-[11px] text-white"
            >
              {{ hit.author }} · {{ hit.width }}×{{ hit.height }}
            </span>
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between border-t border-gray-200 px-5 py-4">
        <div class="flex items-center gap-2 text-sm text-gray-500">
          <button
            type="button"
            class="rounded border border-gray-300 px-2 py-1 disabled:opacity-40"
            :disabled="page <= 1 || loading"
            @click="run(page - 1)"
          >
            이전
          </button>
          <span>{{ page }} 쪽 · 총 {{ total }}장</span>
          <button
            type="button"
            class="rounded border border-gray-300 px-2 py-1 disabled:opacity-40"
            :disabled="hits.length === 0 || loading"
            @click="run(page + 1)"
          >
            다음
          </button>
        </div>

        <button
          type="button"
          class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          :disabled="chosen.size === 0"
          @click="confirm"
        >
          {{ chosen.size }}장 가져오기
        </button>
      </div>
    </div>
  </div>
</template>
