<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { PiecePreview, type PentominoDesign } from '@tangram/shared/pentomino'
import { THEMES, useThemeStore, type ThemeId } from '@/entities/theme'
import { downloadPentominoPdf, soundMuted, toggleSoundMuted } from '@/shared/lib'
import { Button, PanelSection, SelectBox, Toggle } from '@/shared/ui'
import type { usePentominoGame } from '../model/usePentominoGame'

interface Props {
  game: ReturnType<typeof usePentominoGame>
  design: PentominoDesign
  /** 다운로드 파일명에 쓰는 도안 제목 */
  title: string
}
const props = defineProps<Props>()
const game = props.game
const emit = defineEmits<{ reset: []; downloaded: [] }>()

const { t } = useI18n()
const themeStore = useThemeStore()

const themeOptions = computed(() =>
  THEMES.map((theme) => ({ value: theme.id, label: theme.label })),
)

const answerPreview = computed({
  get: () => game.isAnswerPreview.value,
  set: (value: boolean) => (game.isAnswerPreview.value = value),
})

// Toggle 은 '켜짐' 을 받는데 저장된 값은 '꺼짐' 이라 뒤집어 넘긴다
const soundOn = computed({
  get: () => !soundMuted.value,
  set: () => toggleSoundMuted(),
})

// PDF 생성은 몇 초 걸린다 — 끝날 때까지 다시 누르지 못하게 막는다
const downloading = ref(false)

const handleDownloadPdf = async () => {
  if (downloading.value) return
  downloading.value = true
  try {
    await downloadPentominoPdf(
      props.design,
      props.title ? `${t('pentomino.title')}(${props.title})` : t('pentomino.title'),
    )
    emit('downloaded')
  } catch (e) {
    console.error('PDF 다운로드 실패:', e)
  } finally {
    downloading.value = false
  }
}
</script>

<template>
  <!-- 조각 꺼내기 — 이 게임의 핵심이라 맨 위에 둔다.
       같은 조각을 여러 개 받을 수 있어서 남은 개수가 함께 보여야 한다 -->
  <PanelSection :label="t('pentomino.detail.pieces')">
    <p class="mb-3 text-body-xs text-ink-3">{{ t('pentomino.detail.piecesHint') }}</p>

    <div class="grid grid-cols-3 gap-2">
      <div v-for="entry in game.inventory.value" :key="entry.piece" class="relative">
        <button
          type="button"
          class="flex h-20 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed"
          :class="
            entry.total - entry.used > 0
              ? 'border-line bg-surface hover:border-primary'
              : 'border-dashed border-line bg-surface-sub'
          "
          :disabled="entry.total - entry.used === 0"
          :aria-label="t('pentomino.detail.take', { name: entry.piece })"
          @click="game.take(entry.piece)"
        >
          <PiecePreview
            :piece="entry.piece"
            :class="entry.total - entry.used > 0 ? '' : 'opacity-25'"
          />
          <span class="text-[10px] font-bold text-ink-3">{{ entry.piece }}</span>
        </button>

        <!-- 남은 개수 / 받은 개수 -->
        <span
          class="pointer-events-none absolute bottom-1 left-1 rounded bg-ink/80 px-1 text-[10px] font-bold text-white tabular-nums"
        >
          {{ entry.total - entry.used }}/{{ entry.total }}
        </span>

        <button
          v-if="entry.used > 0"
          type="button"
          class="absolute -top-1.5 -right-1.5 grid h-5 w-5 cursor-pointer place-items-center rounded-full bg-ink text-xs leading-none font-bold text-white transition-colors hover:bg-danger-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :aria-label="t('pentomino.detail.putBack', { name: entry.piece })"
          @click="game.putBack(entry.piece)"
        >
          −
        </button>
      </div>
    </div>

    <p class="mt-3 text-body-xs text-ink-3" role="status">
      {{
        game.remainingCount.value > 0
          ? t('pentomino.detail.remainingAll', { count: game.remainingCount.value })
          : t('pentomino.detail.allUsed')
      }}
    </p>
  </PanelSection>

  <PanelSection>
    <Button variant="btn-default" block class="h-11" @click="emit('reset')">
      {{ t('pentomino.detail.reset') }}
    </Button>
  </PanelSection>

  <PanelSection>
    <div class="flex flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <span class="text-body-sm text-ink">{{ t('pentomino.detail.answerPreview') }}</span>
        <Toggle v-model="answerPreview" :aria-label="t('pentomino.detail.answerPreview')" />
      </div>
      <div class="flex items-center justify-between gap-3">
        <span class="text-body-sm text-ink">{{ t('common.sound') }}</span>
        <Toggle v-model="soundOn" :aria-label="t('common.sound')" />
      </div>
    </div>
  </PanelSection>

  <PanelSection :label="t('common.theme')">
    <SelectBox
      :model-value="themeStore.themeId"
      :options="themeOptions"
      @update:model-value="(v) => themeStore.setTheme(v as ThemeId)"
    />
  </PanelSection>

  <!-- 문제 1쪽 + 그 도안이 쓰는 조각 쪽. 칠교와 달리 도안마다 조각 구성이 다르다 -->
  <PanelSection>
    <Button
      variant="btn-default"
      block
      class="h-11"
      :is-loading="downloading"
      @click="handleDownloadPdf"
    >
      {{ t('pentomino.detail.downloadPdf') }}
    </Button>
  </PanelSection>
</template>
