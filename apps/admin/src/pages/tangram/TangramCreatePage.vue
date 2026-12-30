<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import { getPath } from '@tangram/shared/canvas'
import { createTangram } from '@/entities/tangram/api/tangram.api'
import { buildDesign } from '@/entities/tangram/lib'
import TangramCanvas from '@/entities/tangram/ui/TangramCanvas.vue'
import { useTangramEditor } from '@/entities/tangram/useTangramEditor'
import { ROUTE_NAME } from '@/shared/config/routes'
import { uploadViaSupabase } from '@/shared/lib/upload'
import { useToastStore } from '@/shared/stores'

/**
 * 칠교 도안 만들기 — 화면 구성은 펜토미노 도안 만들기와 같다.
 */
const editor = useTangramEditor()
const { selected, pieceList, problem, rotateBy, flip, reset } = editor

const ACTIONS = [
  { key: 'e', label: '왼쪽으로 45°', run: () => rotateBy(-45) },
  { key: 'r', label: '오른쪽으로 45°', run: () => rotateBy(45) },
  { key: 'f', label: '좌우반전', run: () => flip('horizontal') },
  { key: 'g', label: '상하반전', run: () => flip('vertical') },
]

function onKey(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
  const action = ACTIONS.find(({ key }) => key === event.key.toLowerCase())
  if (!action || isSaving.value) return
  action.run()
  event.preventDefault()
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))

// ───── 저장 ─────

const router = useRouter()
const toast = useToastStore()
const canvas = useTemplateRef<{ toSilhouettePng: () => Promise<Blob> }>('canvas')

const title = ref('')
const titleLang = ref<'ko' | 'en' | 'ja'>('ko')
const difficulty = ref(3)
const key = ref('')
const isSaving = ref(false)
const error = ref<string | null>(null)

const canSave = computed(() => !problem.value && !!title.value.trim() && !!key.value.trim())

async function handleSave() {
  if (!canSave.value || isSaving.value) return
  error.value = null
  isSaving.value = true
  try {
    // 고른 조각의 테두리가 썸네일에 찍히지 않도록 선택을 풀고 그린다
    selected.value = []
    await nextTick()

    const pngBlob = await canvas.value!.toSilhouettePng()
    const jsonBlob = new Blob([JSON.stringify(buildDesign(pieceList.value))], {
      type: 'application/json',
    })

    // storageKey 는 파일 경로 식별자일 뿐 번역 key 가 아니다
    const storageKey = `tangram-${Date.now()}`
    const [jsonResponse, imgResponse] = await Promise.all([
      uploadViaSupabase(jsonBlob, `tangram/data/${storageKey}.json`, 'application/json'),
      uploadViaSupabase(pngBlob, `tangram/thumbnail/${storageKey}.png`, 'image/png'),
    ])
    if (!jsonResponse.fileName || !imgResponse.fileName) throw new Error('upload failed')

    const result = await createTangram({
      key: key.value.trim(),
      title: title.value.trim(),
      title_lang: titleLang.value,
      is_official: true,
      difficulty: difficulty.value,
      show_answer_preview: true,
      json_url: jsonResponse.fileName,
      thumbnail_url: imgResponse.fileName,
    })
    if (result.error) throw new Error(result.error)

    toast.add('저장되었습니다', 'success')
    router.push({ name: ROUTE_NAME.TANGRAMS })
  } catch (err) {
    console.error('handleSave error:', err)
    error.value = err instanceof Error ? err.message : '저장에 실패했습니다'
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="p-6">
    <div class="flex items-start justify-between gap-4">
      <div>
        <h1 class="text-heading-lg text-ink">칠교놀이 도안 만들기</h1>
        <p class="mt-1 text-sm text-ink-3">
          일곱 조각을 끌어 모양을 만드세요. 조각을 고르면 위쪽 손잡이로 돌릴 수 있습니다.
        </p>
      </div>
      <RouterLink
        :to="{ name: ROUTE_NAME.TANGRAMS }"
        class="shrink-0 rounded-control border border-line-strong px-4 py-2 text-sm font-medium text-ink-2 hover:bg-surface-sub"
      >
        목록으로
      </RouterLink>
    </div>

    <div class="mt-6 flex flex-col gap-6 xl:flex-row">
      <div class="min-w-0 flex-1">
        <TangramCanvas
          ref="canvas"
          :editor="editor"
          class="mx-auto block max-h-[calc(100dvh-14rem)] max-w-full"
          :class="{ 'pointer-events-none': isSaving }"
        />
        <p class="mt-3 text-center text-xs text-ink-3">
          <kbd class="font-sans font-semibold">E</kbd>/<kbd class="font-sans font-semibold">R</kbd>
          회전 · <kbd class="font-sans font-semibold">F</kbd> 좌우반전 ·
          <kbd class="font-sans font-semibold">G</kbd> 상하반전
        </p>
      </div>

      <aside class="w-full shrink-0 rounded-card border border-line bg-white p-5 xl:w-72">
        <div class="mb-4 flex items-baseline justify-between">
          <p class="text-sm font-medium text-ink-3">조각</p>
          <button
            type="button"
            class="text-xs text-ink-3 hover:text-ink-2"
            :disabled="isSaving"
            @click="reset"
          >
            처음 배치로
          </button>
        </div>

        <div class="grid grid-cols-4 gap-2">
          <button
            v-for="piece in pieceList"
            :key="piece.id"
            type="button"
            class="grid h-14 place-items-center rounded-control border transition-colors hover:border-primary"
            :class="
              selected[0]?.id === piece.id
                ? 'border-primary bg-primary-soft'
                : 'border-line bg-white'
            "
            :aria-label="`${piece.label} 고르기`"
            :aria-pressed="selected[0]?.id === piece.id"
            :title="piece.label"
            :disabled="isSaving"
            @click="selected = [piece]"
          >
            <svg viewBox="-210 -210 420 420" class="h-10 w-10" aria-hidden="true">
              <path
                :d="getPath(piece.coordinates)"
                :fill="piece.fill"
                :transform="`rotate(${piece.rotate})`"
              />
            </svg>
          </button>
        </div>

        <div class="mt-3 grid grid-cols-2 gap-2">
          <button
            v-for="action in ACTIONS"
            :key="action.key"
            type="button"
            class="rounded-control border border-line-strong py-1.5 text-xs font-medium text-ink-2 hover:bg-surface-sub disabled:opacity-40"
            :disabled="!selected.length || isSaving"
            @click="action.run"
          >
            {{ action.label }}
          </button>
        </div>

        <p class="mt-3 text-xs" :class="problem ? 'text-red-600' : 'text-ink-3'" role="status">
          {{ problem ?? '저장할 수 있는 모양입니다' }}
        </p>

        <!-- 저장 — 펜토미노와 같은 항목을 받는다 -->
        <form class="mt-5 space-y-3 border-t border-line pt-5" @submit.prevent="handleSave">
          <div
            v-if="error"
            class="rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            role="alert"
          >
            {{ error }}
          </div>

          <div>
            <label for="tangramTitle" class="mb-1 block text-sm font-medium text-ink-2">
              제목 <span class="text-red-600">*</span>
            </label>
            <input
              id="tangramTitle"
              v-model="title"
              type="text"
              maxlength="40"
              class="input-base"
              :disabled="isSaving"
            />
          </div>

          <div>
            <label for="tangramTitleLang" class="mb-1 block text-sm font-medium text-ink-2">
              제목 언어
            </label>
            <select
              id="tangramTitleLang"
              v-model="titleLang"
              class="input-base"
              :disabled="isSaving"
            >
              <option value="ko">한국어</option>
              <option value="en">English</option>
              <option value="ja">日本語</option>
            </select>
          </div>

          <div>
            <label for="tangramNewDifficulty" class="mb-1 block text-sm font-medium text-ink-2">
              난이도
            </label>
            <select
              id="tangramNewDifficulty"
              v-model.number="difficulty"
              class="input-base"
              :disabled="isSaving"
            >
              <option :value="1">1 - 매우 쉬움</option>
              <option :value="2">2 - 쉬움</option>
              <option :value="3">3 - 보통</option>
              <option :value="4">4 - 어려움</option>
              <option :value="5">5 - 매우 어려움</option>
            </select>
          </div>

          <div>
            <label for="tangramNewKey" class="mb-1 block text-sm font-medium text-ink-2">
              Key <span class="text-red-600">*</span>
            </label>
            <input
              id="tangramNewKey"
              v-model="key"
              type="text"
              class="input-base"
              aria-describedby="tangramNewKeyHint"
              :disabled="isSaving"
            />
            <p id="tangramNewKeyHint" class="mt-1 text-caption text-ink-3">
              메타데이터 메뉴에 등록한 번역 key 를 입력하세요.
            </p>
          </div>

          <button
            type="submit"
            class="btn-primary w-full text-sm disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="!canSave || isSaving"
          >
            {{ isSaving ? '저장 중...' : '저장하기' }}
          </button>
        </form>
      </aside>
    </div>
  </div>
</template>
