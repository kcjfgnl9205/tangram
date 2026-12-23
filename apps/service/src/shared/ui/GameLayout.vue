<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCopyLink } from '@/shared/composables'
import { buildShareUrl } from '@/shared/lib/analytics'
import { useModalStore } from '@/shared/stores/modal.store'
import { provideGameStatus } from './gameStatus'

/**
 * 모든 게임 화면의 공통 껍데기 — 왼쪽은 게임, 오른쪽은 속성 패널.
 *
 *   lg 이상 : 화면 높이를 꽉 쓰고 가로로 쪼갠다. 게임이 남는 폭을 전부 가져가고
 *             속성 패널만 고정 폭으로 오른쪽에 붙는다. 접으면 세로 막대만 남는다.
 *   lg 미만 : 게임 아래로 속성 패널이 쌓인다. 접으면 헤더 줄만 남는다.
 *
 * 높이에서 헤더를 뺀다. 헤더는 h-16(4rem) 에 border-b 1px 이 더 붙어 실제로는 1px 더
 * 크다 — 4rem 만 빼면 화면이 1px 넘쳐 모든 게임에 세로 스크롤바가 생긴다.
 * 헤더를 숨긴 화면은 headerHeight 로 0 을 넘긴다.
 * 무대 맨 위에는 상태 줄이 늘 한 자리를 차지한다 — 시간이 생겼다 사라져도 판이 튀지 않게.
 * 값은 게임이 useGameStatus() 로 올린다(shared/ui/gameStatus).
 *
 * 공유(링크 복사·QR)는 제목 줄 바로 아래 띠에 둔다 — 게임마다 설정 길이가 달라도
 * 늘 같은 자리고, 스크롤 밖(shrink-0)이라 설정이 길어져도 밀려 올라가지 않는다.
 * 폭을 꽉 채우지 않는 이유 — 같은 모양이면 '게임 시작' 보다 중요해 보인다.
 * 둘이 붙는 이유 — 혼자 풀 때는 복사, 옆 사람에게 넘길 때는 QR 로 갈린다.
 */
interface Props {
  /** 펼쳤을 때 속성 패널 폭 (lg 이상에서만 쓰인다) */
  panelWidth?: string
  /** 이 화면 위에 깔린 헤더 높이 — 무대가 화면을 정확히 채우도록 빼 준다 */
  headerHeight?: string
  /** 공유 링크의 utm_content — 어떤 판/도안에서 눌렀는지 구분할 때만 넘긴다 */
  shareContent?: string | number
}
const props = withDefaults(defineProps<Props>(), {
  panelWidth: '304px',
  headerHeight: 'calc(4rem + 1px)',
  shareContent: undefined,
})

// Tailwind 는 런타임 값을 읽지 못한다 — 유틸은 고정해 두고 값만 CSS 변수로 넘긴다
const vars = {
  '--game-panel-w': props.panelWidth,
  '--game-header-h': props.headerHeight,
}

const { t } = useI18n()
const open = ref(true)
const stats = provideGameStatus()

// QR 인코더를 게임 페이지마다 같이 내려보내지 않는다 — 버튼을 눌렀을 때만 받는다
const ShareQrModal = defineAsyncComponent(() => import('./ShareQrModal.vue'))

// 복사·QR 두 버튼은 한 쌍이라 모양이 갈라지면 안 된다 — 클래스를 한 번만 적는다
const SHARE_BUTTON_CLASS =
  'inline-flex cursor-pointer items-center gap-1.5 rounded-control px-2 py-1.5 text-body-sm text-ink-3 transition-colors hover:bg-surface-sub hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

const { handleCopy } = useCopyLink()
const modalStore = useModalStore()

// UTM 을 붙이는 규칙은 shared/lib/analytics/utm 이 소유한다 (docs/utm.md)
const copyLink = () => {
  handleCopy(buildShareUrl(window.location.href, 'copy', props.shareContent))
}

// QR 은 주소를 완성해 넘기지 않는다 — 모달 안의 복사 버튼은 medium 이 copy 여야 한다
const openQr = () => {
  modalStore.onOpen(ShareQrModal, {
    href: window.location.href,
    content: props.shareContent,
  })
}
</script>

<template>
  <div
    class="flex flex-1 flex-col bg-surface-sub lg:h-[calc(100dvh-var(--game-header-h))] lg:flex-row lg:overflow-hidden"
    :style="vars"
  >
    <section class="flex min-w-0 flex-1 flex-col lg:overflow-auto">
      <!-- 상태 줄 — 비어 있어도 자리를 지킨다 -->
      <div class="flex h-12 shrink-0 items-center justify-end gap-2 px-4 lg:px-8">
        <span
          v-for="stat in stats"
          :key="stat.key"
          class="rounded-control border border-line bg-white px-3 py-1.5 text-body-sm text-ink-2"
        >
          {{ stat.label }}
          <strong class="ml-1 font-semibold text-ink tabular-nums">{{ stat.value }}</strong>
        </span>
      </div>

      <div class="flex min-h-0 flex-1 items-center justify-center px-4 pb-4 lg:px-8 lg:pb-8">
        <slot />
      </div>
    </section>

    <aside
      class="flex shrink-0 flex-col border-t border-line bg-white transition-[width] duration-200 lg:overflow-hidden lg:border-t-0 lg:border-l"
      :class="open ? 'lg:[width:var(--game-panel-w)]' : 'lg:w-12'"
    >
      <!-- 접힌 상태(lg 전용) — 펼치는 단추만 남긴다 -->
      <div v-if="!open" class="hidden shrink-0 justify-center py-3 lg:flex">
        <button
          type="button"
          class="grid h-8 w-8 cursor-pointer place-items-center rounded-control text-ink-3 transition-colors hover:bg-surface-sub hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :aria-label="t('common.panel.expand')"
          aria-expanded="false"
          @click="open = true"
        >
          <svg viewBox="0 0 20 20" fill="none" class="h-4 w-4" aria-hidden="true">
            <path
              d="M12.5 4.5 7 10l5.5 5.5"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <!-- 헤더 — lg 에서는 펼쳤을 때만 보인다 -->
      <div
        class="flex shrink-0 items-center gap-2 border-b border-line px-5 py-4"
        :class="open ? '' : 'lg:hidden'"
      >
        <slot name="panelHeader" />

        <button
          type="button"
          class="ml-auto grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-control text-ink-3 transition-colors hover:bg-surface-sub hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :aria-label="open ? t('common.panel.collapse') : t('common.panel.expand')"
          :aria-expanded="open"
          @click="open = !open"
        >
          <!-- lg 에서는 오른쪽(접힘), 그 아래에서는 위/아래를 가리킨다 -->
          <svg
            viewBox="0 0 20 20"
            fill="none"
            class="h-4 w-4 transition-transform duration-200"
            :class="open ? 'rotate-90 lg:rotate-180' : '-rotate-90 lg:rotate-0'"
            aria-hidden="true"
          >
            <path
              d="M12.5 4.5 7 10l5.5 5.5"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <!-- 공유 — 모든 게임이 공통으로 갖는다 -->
      <div v-show="open" class="flex shrink-0 justify-end gap-1 border-b border-line px-5 py-2">
        <button type="button" :class="SHARE_BUTTON_CLASS" @click="copyLink">
          <svg viewBox="0 0 20 20" fill="none" class="h-4 w-4 shrink-0" aria-hidden="true">
            <path
              d="M8.5 11.5a3 3 0 0 0 4.24 0l2.4-2.4a3 3 0 1 0-4.24-4.24l-.86.86M11.5 8.5a3 3 0 0 0-4.24 0l-2.4 2.4a3 3 0 1 0 4.24 4.24l.86-.86"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          {{ t('common.copyLink') }}
        </button>

        <button type="button" :class="SHARE_BUTTON_CLASS" @click="openQr">
          <!-- 모서리 눈 세 개 + 본문 점 — QR 을 가장 적은 획으로 알아보게 하는 모양 -->
          <svg viewBox="0 0 20 20" fill="none" class="h-4 w-4 shrink-0" aria-hidden="true">
            <g stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
              <rect x="2.75" y="2.75" width="5" height="5" rx="1" />
              <rect x="12.25" y="2.75" width="5" height="5" rx="1" />
              <rect x="2.75" y="12.25" width="5" height="5" rx="1" />
            </g>
            <path
              d="M12.25 12.25h2m2.5 0h.5m-5 2.5v2.5m2.5 0h2.5m0-2.5v0"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
          {{ t('common.shareQr') }}
        </button>
      </div>

      <div v-show="open" class="min-h-0 flex-1 lg:overflow-y-auto">
        <slot name="panel" />
      </div>
    </aside>
  </div>
</template>
