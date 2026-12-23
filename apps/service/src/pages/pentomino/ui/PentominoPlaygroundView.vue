<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  PIECE_NAMES,
  PentominoCanvas,
  PiecePreview,
  UNIT,
  buildDesign,
  isValidPieces,
  useCanvasEditor,
} from '@tangram/shared/pentomino'
import { preloadSfx, sfx } from '@/shared/lib'
import { useResizeObserver } from '@/shared/lib/composable'
import { Button, GameLayout, PanelSection } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import { useToastStore } from '@/shared/stores/toast.store'
import PentominoInfoModal from './PentominoInfoModal.vue'
import PentominoSaveModal from './PentominoSaveModal.vue'

/**
 * 나만의 펜토미노 도안 만들기 — 칠교놀이의 playground 와 같은 자리다.
 * 어드민 만들기 화면과 같은 컴포저블(`useCanvasEditor`)을 쓰되, 여기서는 조각을
 * 몇 개든 꺼내 쓸 수 있고 다 만들면 '모두의 도안' 으로 올린다.
 */
const { t } = useI18n()
const modalStore = useModalStore()
const toast = useToastStore()

const editor = useCanvasEditor()

// 칠교놀이와 같은 놓는 소리 — 회전·반전에는 내지 않는다
preloadSfx('place')
const onActionEnd = (kind: 'move' | 'rotate' | 'flip') => kind === 'move' && sfx.place()
const canvas = useTemplateRef<{ toSilhouettePng: () => Promise<Blob> }>('canvas')

// 상세 화면과 같은 방식 — 판을 컨테이너에 맞춰 px 로 잡는다
const container = ref<HTMLElement | null>(null)
const size = ref({ width: 0, height: 0 })

const fit = (parentW: number, parentH: number) => {
  if (!parentW || !parentH) return
  const aspect = editor.width / editor.height
  const widthBasedHeight = parentW / aspect
  size.value =
    widthBasedHeight <= parentH
      ? { width: Math.floor(parentW), height: Math.floor(widthBasedHeight) }
      : { width: Math.floor(parentH * aspect), height: Math.floor(parentH) }
}

useResizeObserver(container, (entry) => fit(entry.contentRect.width, entry.contentRect.height))
onMounted(() => {
  const rect = container.value?.getBoundingClientRect()
  if (rect) fit(rect.width, rect.height)
})

const canvasStyle = computed(() => ({
  width: `${size.value.width}px`,
  height: `${size.value.height}px`,
}))

const pieceCount = computed(() => editor.pieces.value.length)
const openInfo = () => modalStore.onOpen(PentominoInfoModal)

const preparing = ref(false)

const handleSave = async () => {
  if (preparing.value) return
  const design = buildDesign({
    pieces: editor.pieces.value,
    unit: UNIT,
    width: editor.width,
    height: editor.height,
  })
  if (!isValidPieces(design.pieces)) {
    toast.add(t('pentomino.playground.empty'), 'warning')
    return
  }

  preparing.value = true
  try {
    // 캡처 전 선택 해제 — 회전 손잡이가 썸네일에 찍히지 않도록 한 프레임 기다린다
    editor.selectedObjects.value = []
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))

    const thumbnail = await canvas.value!.toSilhouettePng()
    modalStore.onOpen(PentominoSaveModal, { design, thumbnail })
  } catch (e) {
    console.error(e)
    toast.add(t('pentomino.playground.save.fail'), 'error')
  } finally {
    preparing.value = false
  }
}
</script>

<template>
  <GameLayout>
    <div
      ref="container"
      class="flex h-[60dvh] w-full items-center justify-center overflow-hidden lg:h-full"
    >
      <PentominoCanvas
        ref="canvas"
        :editor="editor"
        :style="canvasStyle"
        preserveAspectRatio="none"
        board-class="rounded-2xl border-2 border-[var(--theme-border)] bg-[var(--theme-bg)]"
        @action-end="onActionEnd"
      />
    </div>

    <template #panelHeader>
      <h1 class="min-w-0 flex-1 truncate text-body-lg font-semibold text-ink">
        {{ t('pentomino.playground.title') }}
      </h1>
      <button
        type="button"
        class="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-body-xs font-semibold text-ink-3 transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :aria-label="t('pentomino.info.open')"
        @click="openInfo"
      >
        <span aria-hidden="true">i</span>
      </button>
    </template>

    <template #panel>
      <PanelSection :label="t('pentomino.detail.pieces')">
        <p class="mb-3 text-body-xs text-ink-3">{{ t('pentomino.playground.piecesHint') }}</p>

        <div class="grid grid-cols-3 gap-2">
          <div v-for="piece in PIECE_NAMES" :key="piece" class="relative">
            <button
              type="button"
              class="flex h-20 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              :class="
                editor.countOf(piece)
                  ? 'border-line bg-surface'
                  : 'border-dashed border-line bg-surface-sub'
              "
              :aria-label="t('pentomino.detail.take', { name: piece })"
              @click="editor.add(piece)"
            >
              <PiecePreview :piece="piece" :class="editor.countOf(piece) ? '' : 'opacity-30'" />
              <span class="text-[10px] font-bold text-ink-3">{{ piece }}</span>
            </button>

            <template v-if="editor.countOf(piece)">
              <span
                class="pointer-events-none absolute bottom-1 left-1 rounded bg-ink/80 px-1 text-[10px] font-bold text-white tabular-nums"
              >
                ×{{ editor.countOf(piece) }}
              </span>
              <button
                type="button"
                class="absolute -top-1.5 -right-1.5 grid h-5 w-5 cursor-pointer place-items-center rounded-full bg-ink text-xs leading-none font-bold text-white transition-colors hover:bg-danger-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                :aria-label="t('pentomino.detail.putBack', { name: piece })"
                @click="editor.removeLast(piece)"
              >
                −
              </button>
            </template>
          </div>
        </div>

        <p class="mt-3 text-body-xs text-ink-3">
          {{ t('pentomino.playground.placed', { count: pieceCount, cells: pieceCount * 5 }) }}
        </p>
      </PanelSection>

      <PanelSection>
        <div class="flex flex-col gap-2">
          <Button
            variant="btn-blue"
            block
            class="h-11"
            :is-loading="preparing"
            :disabled="pieceCount === 0"
            @click="handleSave"
          >
            {{ t('pentomino.playground.save.submit') }}
          </Button>
          <Button
            variant="btn-default"
            block
            class="h-11"
            :disabled="pieceCount === 0"
            @click="editor.clear()"
          >
            {{ t('pentomino.playground.clear') }}
          </Button>
        </div>
      </PanelSection>

      <PanelSection>
        <p class="text-body-xs text-ink-3">{{ t('pentomino.playground.disclaimer') }}</p>
      </PanelSection>
    </template>
  </GameLayout>
</template>
