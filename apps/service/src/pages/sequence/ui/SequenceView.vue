<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { SequenceRankingModal } from '@/entities/sequence'
import { SPEEDS, SequenceBoard, type Speed } from '@/features/sequence-game'
import { soundMuted, toggleSoundMuted } from '@/shared/lib'
import { Button, GameLayout, PanelSection, Radio, Toggle } from '@/shared/ui'
import { useModalStore } from '@/shared/stores/modal.store'
import SequenceInfoModal from './SequenceInfoModal.vue'

const { t } = useI18n()
const modalStore = useModalStore()

// 버튼이 많을수록 어떤 버튼이었는지 헷갈려 어려워진다
const LEVELS = [
  { id: 'easy', buttons: 4 },
  { id: 'normal', buttons: 6 },
  { id: 'hard', buttons: 9 },
] as const

// 버튼 4개는 순서가 길어져도 헷갈릴 일이 적어 기억 게임이 되기 전에 지루해진다.
// 6개를 기본으로 열고, 어려우면 '쉬움' 으로 내려가게 한다
const selectedId = ref<(typeof LEVELS)[number]['id']>('normal')
const selected = computed(() => LEVELS.find((l) => l.id === selectedId.value) ?? LEVELS[0])
const speed = ref<Speed>('normal')
const SPEED_IDS = Object.keys(SPEEDS) as Speed[]
const playing = ref(false)
// 같은 판을 다시 시작할 때 보드를 새로 만들기 위한 키
const round = ref(0)

// Toggle 은 '켜짐' 을 받는데 저장된 값은 '꺼짐' 이라 뒤집어 넘긴다
const soundOn = computed({
  get: () => !soundMuted.value,
  set: () => toggleSoundMuted(),
})

// 판을 바꾸면 하던 판을 접는다 — 카드 뒤집기와 같이 시작은 한 번 더 누르게 한다
watch([selectedId, speed], () => {
  playing.value = false
})

const start = () => {
  round.value += 1
  playing.value = true
}

const openInfo = () => modalStore.onOpen(SequenceInfoModal)

const openRanking = () =>
  modalStore.onOpen(SequenceRankingModal, {
    board: selected.value.id,
    label: `${t(`sequence.level.${selected.value.id}`)} · ${t('sequence.level.buttons', { n: selected.value.buttons })}`,
  })
</script>

<template>
  <GameLayout>
    <!-- ───────── 왼쪽(모바일에선 위): 게임 ───────── -->
    <!-- 시작 전에도 게임기는 대기 화면으로 켜 둔다 — 판을 바꾸면 버튼 배열도 바로 바뀐다 -->
    <SequenceBoard
      :key="`${selected.id}-${speed}-${round}`"
      :board="selected.id"
      :buttons="selected.buttons"
      :speed="speed"
      :auto-start="playing"
      @retry="start"
    />

    <!-- ───────── 오른쪽(모바일에선 아래): 속성 ───────── -->
    <template #panelHeader>
      <h1 class="min-w-0 flex-1 truncate text-body-lg font-semibold text-ink">
        {{ t('sequence.title') }}
      </h1>
      <button
        type="button"
        class="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-body-xs font-semibold text-ink-3 transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :aria-label="t('sequence.info.open')"
        @click="openInfo"
      >
        <span aria-hidden="true">i</span>
      </button>
    </template>

    <template #panel>
      <PanelSection :label="t('sequence.level.title')">
        <div class="flex flex-col gap-2.5">
          <Radio
            v-for="level in LEVELS"
            :key="level.id"
            v-model="selectedId"
            name="sequence-level"
            :value="level.id"
          >
            {{ t(`sequence.level.${level.id}`) }}
            <span class="ml-1 opacity-70"
              >({{ t('sequence.level.buttons', { n: level.buttons }) }})</span
            >
          </Radio>
        </div>
      </PanelSection>

      <PanelSection :label="t('sequence.speed.title')">
        <div class="grid grid-cols-3 gap-2">
          <Radio
            v-for="id in SPEED_IDS"
            :key="id"
            v-model="speed"
            name="sequence-speed"
            :value="id"
          >
            {{ t(`sequence.speed.${id}`) }}
          </Radio>
        </div>
        <p v-if="speed !== 'normal'" class="mt-2 text-body-xs text-ink-3">
          {{ t('sequence.ranking.onlyNormal') }}
        </p>
      </PanelSection>

      <PanelSection>
        <div class="flex items-center justify-between gap-3">
          <span class="text-body-sm text-ink">{{ t('memory.sound.label') }}</span>
          <Toggle v-model="soundOn" :aria-label="t('memory.sound.label')" />
        </div>
      </PanelSection>

      <PanelSection>
        <div class="flex flex-col gap-2">
          <Button variant="btn-blue" block class="h-11" @click="start">
            {{ playing ? t('sequence.result.retry') : t('sequence.start') }}
          </Button>
          <Button variant="btn-default" block class="h-11" @click="openRanking">
            {{ t('sequence.ranking.open') }}
          </Button>
        </div>
      </PanelSection>
    </template>
  </GameLayout>
</template>
