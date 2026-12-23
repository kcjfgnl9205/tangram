<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import {
  PIECE_NAMES,
  PentominoCanvas,
  PiecePreview,
  UNIT,
  buildDesign,
  isValidPieces,
  useCanvasEditor,
} from '@tangram/shared/pentomino'
import { createPentomino } from '@/entities/pentomino/api/pentomino.api'
import { uploadViaSupabase } from '@/shared/lib/upload'
import { ROUTE_NAME } from '@/shared/config/routes'

/**
 * 펜토미노 도안 만들기 — 칠교놀이와 같은 방식이다.
 * 다만 **같은 조각을 여러 개 쓸 수 있어서** 오른쪽 목록은 고르기가 아니라 더하기다.
 * 여기서 쓴 조각 구성이 그대로 플레이어가 받는 조각 구성이 된다.
 */
const editor = useCanvasEditor()

const KEYS: Record<string, () => void> = {
  r: () => editor.rotateBy(45),
  e: () => editor.rotateBy(-45),
  f: () => editor.flip('horizontal'),
  g: () => editor.flip('vertical'),
}

function onKey(event: KeyboardEvent) {
  if (event.target instanceof HTMLInputElement) return
  if (event.key === 'Backspace' || event.key === 'Delete') {
    editor.removeSelected()
    event.preventDefault()
    return
  }
  const action = KEYS[event.key.toLowerCase()]
  if (!action) return
  action()
  event.preventDefault()
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))

// ───── 저장 ─────

const router = useRouter()
const canvas = useTemplateRef<{ toSilhouettePng: () => Promise<Blob> }>('canvas')

const title = ref('')
const titleLang = ref<'ko' | 'en' | 'ja'>('ko')
const difficulty = ref(3)
const isOfficial = ref(true)
const key = ref('')
const isSaving = ref(false)
const error = ref<string | null>(null)

const canSave = computed(() => editor.pieces.value.length > 0 && title.value.trim().length > 0)

async function handleSave() {
  error.value = null
  if (!canSave.value || isSaving.value) return

  const design = buildDesign({
    pieces: editor.pieces.value,
    unit: UNIT,
    width: editor.width,
    height: editor.height,
  })
  if (!isValidPieces(design.pieces)) {
    error.value = '조각 구성이 올바르지 않습니다'
    return
  }
  // 추천 도안은 key 로 translation_meta 의 다국어 제목을 찾는다
  if (isOfficial.value && !key.value.trim()) {
    error.value = '추천 도안은 key를 입력해야 합니다 (메타데이터에 번역 등록 후 입력)'
    return
  }

  isSaving.value = true
  try {
    // 캡처 전 선택 해제 — 회전 핸들이 PNG 에 찍히지 않도록 한 프레임 기다린다
    editor.selectedObjects.value = []
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))

    const pngBlob = await canvas.value!.toSilhouettePng()
    const jsonBlob = new Blob([JSON.stringify(design)], { type: 'application/json' })

    // storageKey 는 파일 경로 식별자일 뿐 번역 key 가 아니다
    const storageKey = `pentomino-${Date.now()}`
    const [jsonResponse, imgResponse] = await Promise.all([
      uploadViaSupabase(jsonBlob, `pentomino/data/${storageKey}.json`, 'application/json'),
      uploadViaSupabase(pngBlob, `pentomino/thumbnail/${storageKey}.png`, 'image/png'),
    ])
    if (!jsonResponse.fileName || !imgResponse.fileName) throw new Error('upload failed')

    const result = await createPentomino({
      key: key.value.trim() || null,
      title: title.value.trim(),
      title_lang: titleLang.value,
      is_official: isOfficial.value,
      difficulty: difficulty.value,
      show_answer_preview: true,
      pieces: design.pieces,
      json_url: jsonResponse.fileName,
      thumbnail_url: imgResponse.fileName,
    })
    if (result.error) throw new Error(result.error)

    router.push({ name: ROUTE_NAME.PENTOMINO })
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
        <h1 class="text-heading-lg text-gray-900">펜토미노 도안 만들기</h1>
        <p class="mt-1 text-sm text-gray-500">
          오른쪽에서 조각을 누르면 캔버스에 하나씩 올라갑니다. 같은 조각을 여러 번 써도 됩니다.
        </p>
      </div>
      <RouterLink
        :to="{ name: ROUTE_NAME.PENTOMINO }"
        class="shrink-0 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        목록으로
      </RouterLink>
    </div>

    <div class="mt-6 flex flex-col gap-6 xl:flex-row">
      <div class="min-w-0 flex-1">
        <PentominoCanvas ref="canvas" :editor="editor" />
        <p class="mt-3 text-xs text-gray-400">
          <kbd class="font-sans font-semibold">R</kbd>/<kbd class="font-sans font-semibold">E</kbd>
          회전 · <kbd class="font-sans font-semibold">F</kbd> 좌우반전 ·
          <kbd class="font-sans font-semibold">G</kbd> 상하반전 ·
          <kbd class="font-sans font-semibold">Delete</kbd> 빼기
        </p>
      </div>

      <aside class="w-full shrink-0 rounded-xl border border-gray-200 bg-white p-5 xl:w-72">
        <div class="mb-4 flex items-baseline justify-between">
          <p class="text-sm font-medium text-gray-500">조각</p>
          <button
            v-if="editor.pieces.value.length"
            type="button"
            class="text-xs text-gray-400 hover:text-gray-600"
            @click="editor.clear()"
          >
            전부 빼기
          </button>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div v-for="piece in PIECE_NAMES" :key="piece" class="relative">
            <button
              type="button"
              class="flex h-20 w-full flex-col items-center justify-center gap-1 rounded-lg border transition-colors hover:border-blue-400"
              :class="
                editor.countOf(piece)
                  ? 'border-gray-200 bg-white'
                  : 'border-dashed border-gray-300 bg-gray-50'
              "
              :aria-label="`${piece} 조각 추가`"
              @click="editor.add(piece)"
            >
              <PiecePreview :piece="piece" :class="editor.countOf(piece) ? '' : 'opacity-30'" />
              <span class="text-[10px] font-bold text-gray-400">{{ piece }}</span>
            </button>

            <template v-if="editor.countOf(piece)">
              <span
                class="pointer-events-none absolute bottom-1 left-1 rounded bg-gray-900/80 px-1 text-[10px] font-bold text-white"
              >
                ×{{ editor.countOf(piece) }}
              </span>
              <button
                type="button"
                class="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gray-900 text-xs leading-none font-bold text-white hover:bg-red-600"
                :aria-label="`${piece} 조각 하나 빼기`"
                @click="editor.removeLast(piece)"
              >
                −
              </button>
            </template>
          </div>
        </div>

        <p class="mt-4 text-xs text-gray-400">
          올린 조각 {{ editor.pieces.value.length }}개 · {{ editor.pieces.value.length * 5 }}칸
        </p>

        <!-- 저장 — 칠교놀이와 같은 항목을 받는다 -->
        <div class="mt-6 space-y-3 border-t border-gray-200 pt-5">
          <div
            v-if="error"
            class="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {{ error }}
          </div>

          <div>
            <label for="pentominoTitle" class="mb-1 block text-sm font-medium text-gray-700">
              제목 <span class="text-red-600">*</span>
            </label>
            <input
              id="pentominoTitle"
              v-model="title"
              type="text"
              maxlength="40"
              class="input-base"
              :disabled="isSaving"
            />
          </div>

          <div>
            <label for="pentominoTitleLang" class="mb-1 block text-sm font-medium text-gray-700">
              제목 언어
            </label>
            <select
              id="pentominoTitleLang"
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
            <label
              for="pentominoNewDifficulty"
              class="mb-1 block text-sm font-medium text-gray-700"
            >
              난이도
            </label>
            <select
              id="pentominoNewDifficulty"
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

          <div class="flex items-center">
            <input
              id="pentominoNewOfficial"
              v-model="isOfficial"
              type="checkbox"
              class="h-4 w-4 cursor-pointer rounded border-gray-300"
              :disabled="isSaving"
            />
            <label
              for="pentominoNewOfficial"
              class="ml-2 cursor-pointer text-sm font-medium text-gray-700"
            >
              추천 도안으로 노출
            </label>
          </div>

          <div>
            <label for="pentominoNewKey" class="mb-1 block text-sm font-medium text-gray-700">
              Key <span v-if="isOfficial" class="text-red-600">*</span>
            </label>
            <input
              id="pentominoNewKey"
              v-model="key"
              type="text"
              class="input-base"
              :disabled="isSaving"
            />
          </div>

          <button
            type="button"
            class="btn-primary w-full text-sm"
            :disabled="!canSave || isSaving"
            @click="handleSave"
          >
            {{ isSaving ? '저장 중...' : '저장하기' }}
          </button>
        </div>
      </aside>
    </div>
  </div>
</template>
