<script setup lang="ts">
import { computed } from 'vue'
import { encode } from 'uqr'
import { useI18n } from 'vue-i18n'
import { useCopyLink } from '@/shared/composables'
import { buildShareUrl } from '@/shared/lib/analytics'
import Button from './Button.vue'
import ModalHeader from './ModalHeader.vue'

/**
 * 공유 QR — 옆 사람 휴대폰으로 바로 넘기는 용도.
 *
 * 주소를 완성된 꼴로 받지 않고 `href` + `content` 로 받는 이유 — 같은 화면에서
 * QR 로 찍는 링크(`utm_medium=qr`)와 복사해 가는 링크(`copy`)는 서로 다른 값을
 * 달아야 한다. 하나만 받으면 모달 안에서 복사한 링크까지 QR 로 집계된다.
 */
interface Props {
  /** 공유할 페이지 주소 — UTM 은 이 안에서 붙인다 */
  href: string
  /** 어떤 판/도안인지 구분할 값 (utm_content) */
  content?: string | number
}
const props = withDefaults(defineProps<Props>(), { content: undefined })
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()
const { handleCopy } = useCopyLink()

const qrUrl = computed(() => buildShareUrl(props.href, 'qr', props.content))
const copyUrl = computed(() => buildShareUrl(props.href, 'copy', props.content))

/**
 * QR 규격은 테두리에 4칸짜리 빈 여백(quiet zone)을 요구한다 — 없으면 못 읽는
 * 기계가 있다. uqr 의 border 가 그만큼을 행렬에 미리 넣어 준다(기본값은 1칸).
 */
const QUIET_ZONE = 4

/**
 * uqr 은 켜진 칸을 boolean 행렬로만 준다. 칸마다 <rect> 를 두면 요소가 700 개를
 * 넘으므로, 한 <path> 의 하위 명령으로 모아 그린다.
 */
const qr = computed(() => {
  const { data, size } = encode(qrUrl.value, { border: QUIET_ZONE })
  const parts: string[] = []

  for (let y = 0; y < size; y += 1) {
    const row = data[y]
    if (!row) continue
    for (let x = 0; x < size; x += 1) {
      if (row[x]) parts.push(`M${x} ${y}h1v1h-1z`)
    }
  }

  return { path: parts.join(''), extent: size }
})
</script>

<template>
  <div
    class="w-[min(92vw,360px)] rounded-panel bg-white shadow-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="share-qr-title"
  >
    <ModalHeader :title="t('common.qr.title')" title-id="share-qr-title" @close="emit('close')" />

    <div class="flex flex-col items-center gap-3 px-5 py-5">
      <!-- 테마 색을 입히지 않는다 — QR 은 흑백 대비 자체가 규격이다 -->
      <svg
        :viewBox="`0 0 ${qr.extent} ${qr.extent}`"
        class="h-[216px] w-[216px] rounded-control border border-line bg-white"
        shape-rendering="crispEdges"
        role="img"
        :aria-label="t('common.qr.alt')"
      >
        <path :d="qr.path" fill="var(--color-ink)" />
      </svg>

      <p class="text-center text-body-sm text-ink-2">{{ t('common.qr.hint') }}</p>

      <p
        class="w-full rounded-control bg-surface-sub px-3 py-2 text-center text-body-xs break-all text-ink-3"
      >
        {{ copyUrl }}
      </p>
    </div>

    <div class="flex gap-2 border-t border-line px-5 py-4">
      <Button block @click="handleCopy(copyUrl)">{{ t('common.copyLink') }}</Button>
      <Button variant="btn-blue" block @click="emit('close')">{{ t('common.close') }}</Button>
    </div>
  </div>
</template>
