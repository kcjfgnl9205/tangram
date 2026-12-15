<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { useCanvasStore } from '@/entities/canvas'
import { THEMES, useThemeStore, type ThemeId } from '@/entities/theme'
import { incrementTangramDownload } from '@/entities/tangram'
import { downloadCanvasPdf, soundMuted, toggleSoundMuted } from '@/shared/lib'
import { Button, PanelSection, SelectBox, Toggle } from '@/shared/ui'

interface Props {
  /** 다운로드 파일명에 쓰는 도안 제목 */
  title: string
}
const props = defineProps<Props>()
const emit = defineEmits<{ reset: [] }>()

const { t } = useI18n()
const themeStore = useThemeStore()
const canvasStore = useCanvasStore()
const { isAnswerPreview, currentPuzzle } = storeToRefs(canvasStore)

const themeOptions = computed(() =>
  THEMES.map((theme) => ({ value: theme.id, label: theme.label })),
)

// 스위치는 누를 때마다 뒤집히므로 넘어온 값은 쓰지 않는다 — 힌트 집계가 토글 쪽에 있다
const answerPreview = computed({
  get: () => isAnswerPreview.value,
  set: () => canvasStore.toggleAnswerPreview(),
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
    await downloadCanvasPdf(props.title ? `칠교놀이(${props.title}).pdf` : '칠교놀이.pdf')
    // 다운로드가 끝난 뒤에만 센다
    if (currentPuzzle.value?.id) await incrementTangramDownload(currentPuzzle.value.id)
  } catch (e) {
    console.error('PDF 다운로드 실패:', e)
  } finally {
    downloading.value = false
  }
}
</script>

<template>
  <PanelSection>
    <Button variant="btn-default" block class="h-11" @click="emit('reset')">
      {{ t('tangram.detail.toolbar.reset') }}
    </Button>
  </PanelSection>

  <PanelSection>
    <div class="flex flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <span class="text-body-sm text-ink">{{ t('tangram.detail.toolbar.answerPreview') }}</span>
        <Toggle v-model="answerPreview" :aria-label="t('tangram.detail.toolbar.answerPreview')" />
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

  <PanelSection>
    <Button
      variant="btn-default"
      block
      class="h-11"
      :is-loading="downloading"
      @click="handleDownloadPdf"
    >
      {{ t('tangram.detail.toolbar.downloadPdf') }}
    </Button>
  </PanelSection>
</template>
