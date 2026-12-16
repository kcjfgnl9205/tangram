<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { PentominoDesign } from '@tangram/shared/pentomino'
import { RouteNames } from '@/app/router/router-name'
import { createPentomino } from '@/entities/pentomino'
import { Button, ButtonIcon, Input, SelectBox } from '@/shared/ui'
import {
  canCreatePentominoToday,
  DAILY_CREATE_LIMIT,
  incrementPentominoCreateCount,
} from '@/shared/lib'
import { uploadViaSupabase } from '@/shared/lib/r2/upload'
import { useToastStore } from '@/shared/stores/toast.store'
import type { Locale } from '@/shared/types'

interface Props {
  /** 지금 판에 놓인 도안 */
  design: PentominoDesign
  /** 목록 썸네일로 올릴 실루엣 PNG — 모달을 열기 전에 떠 둔다 */
  thumbnail: Blob
}
const props = defineProps<Props>()
const emit = defineEmits<{ close: [] }>()

const { t, locale } = useI18n()
const router = useRouter()
const toast = useToastStore()

const TITLE_MAX = 40
const title = ref('')
const titleError = ref('')
const difficulty = ref(3)
const submitting = ref(false)

const validateTitle = () => {
  const value = title.value.trim()
  if (!value) {
    titleError.value = t('pentomino.playground.save.titleRequired')
    return false
  }
  if (value.length > TITLE_MAX) {
    titleError.value = t('pentomino.playground.save.titleTooLong', { max: TITLE_MAX })
    return false
  }
  titleError.value = ''
  return true
}

watch(title, () => {
  if (titleError.value) validateTitle()
})

const difficultyOptions = computed(() =>
  [1, 2, 3, 4, 5].map((level) => ({
    label: t(`pentomino.playground.save.level${level}`),
    value: level,
  })),
)

const handleSubmit = async () => {
  if (submitting.value || !validateTitle()) return

  if (!canCreatePentominoToday()) {
    toast.add(t('pentomino.playground.save.limitReached', { limit: DAILY_CREATE_LIMIT }), 'error')
    return
  }

  submitting.value = true
  try {
    const jsonBlob = new Blob([JSON.stringify(props.design)], { type: 'application/json' })
    // storageKey 는 파일 경로 식별자일 뿐 번역 key 가 아니다
    const storageKey = `playground-${Date.now()}`
    const [jsonResponse, imgResponse] = await Promise.all([
      uploadViaSupabase(jsonBlob, `pentomino/data/${storageKey}.json`, 'application/json'),
      uploadViaSupabase(props.thumbnail, `pentomino/thumbnail/${storageKey}.png`, 'image/png'),
    ])
    if (!jsonResponse.fileName || !imgResponse.fileName) throw new Error('upload failed')

    await createPentomino({
      title: title.value.trim(),
      title_lang: locale.value as Locale,
      difficulty: difficulty.value,
      pieces: props.design.pieces,
      json_url: jsonResponse.fileName,
      thumbnail_url: imgResponse.fileName,
    })

    // 생성에 성공했을 때만 오늘 개수를 센다
    incrementPentominoCreateCount()

    toast.add(t('pentomino.playground.save.success'), 'success')
    router.push({ name: RouteNames.PENTOMINO_LIST, query: { tab: 'community' } })
    emit('close')
  } catch (e) {
    console.error(e)
    toast.add(t('pentomino.playground.save.fail'), 'error')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div
    class="bg-white shadow-2xl flex flex-col overflow-hidden w-full h-full md:w-[min(92vw,480px)] md:h-auto md:max-h-[90vh] md:rounded-2xl"
    role="dialog"
    :aria-label="t('pentomino.playground.save.title')"
  >
    <div class="flex items-center justify-between px-5 h-14 border-b border-neutral-200">
      <h2 class="text-heading-sm">{{ t('pentomino.playground.save.title') }}</h2>
      <ButtonIcon
        icon="close-icon"
        size="md"
        :aria-label="t('common.close')"
        @click="emit('close')"
      />
    </div>

    <form class="flex-1 overflow-y-auto px-6 py-6 space-y-5" @submit.prevent="handleSubmit">
      <p class="text-body-sm text-neutral-500">
        {{ t('pentomino.playground.save.description') }}
      </p>

      <Input
        v-model="title"
        :label="t('pentomino.playground.save.titleLabel')"
        :placeholder="t('pentomino.playground.save.titlePlaceholder')"
        :error="titleError"
        :maxlength="TITLE_MAX"
        required
        @blur="validateTitle"
      />

      <SelectBox
        v-model="difficulty"
        :label="t('pentomino.playground.save.difficulty')"
        :options="difficultyOptions"
      />

      <div class="flex justify-end gap-2 pt-2">
        <Button type="button" variant="btn-default" @click="emit('close')">
          {{ t('pentomino.playground.save.cancel') }}
        </Button>
        <Button type="submit" variant="btn-blue" :is-loading="submitting">
          {{ t('pentomino.playground.save.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
