<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useCanvasStore } from '@/entities/canvas'
import { useModalStore } from '@/shared/stores/modal.store'
import {
  setSymmetryHorizontal,
  setSymmetryVertical,
  soundMuted,
  toggleSoundMuted,
} from '@/shared/lib'
import { Icon } from '@/shared/ui'
import { SaveModal } from '@/widgets/canvas'

/**
 * 캔버스 안 아이콘 — 자유 놀이(playground) 전용.
 *
 * 위쪽 아이콘 줄은 자유 놀이(playground) 전용이다 — 도안 풀이 화면에서는
 * 오른쪽 설정 패널(GameLayout)이 되돌리기·정답 미리보기·소리·테마를 맡는다.
 * 좌우·상하 반전은 고른 조각에 바로 거는 조작이라 두 모드 모두 캔버스 안에 둔다.
 */
const modalStore = useModalStore()

const canvasStore = useCanvasStore()
const { selectedObjects, currentPuzzle, viewBox } = storeToRefs(canvasStore)

const iconSize = 90
const gap = 20

// currentPuzzle 이 없으면 자유 놀이다
const isPlayground = computed(() => !currentPuzzle.value)

const handleSave = () => {
  modalStore.onOpen(SaveModal, {}, { transition: 'up', isBackgroundClose: true })
}

// 아이콘은 현재 상태를 보여 준다 — 켜져 있으면 스피커, 꺼져 있으면 X 스피커
const toolbars = computed(() => [
  { icon: 'save-icon', onClick: handleSave },
  { icon: soundMuted.value ? 'sound-off-icon' : 'sound-on-icon', onClick: toggleSoundMuted },
])

const bottomToolbars = [
  { icon: 'horizontal-flip-icon', onClick: setSymmetryHorizontal },
  { icon: 'vertical-flip-icon', onClick: setSymmetryVertical },
]
</script>

<template>
  <!-- 저장·소리 — 자유 놀이에만 -->
  <template v-if="isPlayground">
    <template v-for="(toolbar, index) in toolbars" :key="index">
      <g
        class="cursor-pointer toolbar group"
        :transform="`translate(${12 + index * (iconSize + gap)}, ${12})`"
        @click="toolbar.onClick"
      >
        <Icon :icon="toolbar.icon" />
      </g>
    </template>
  </template>

  <!-- 좌우·상하 반전 — 조각을 고르면 두 모드 모두에서 뜬다 -->
  <template v-if="selectedObjects.length > 0">
    <template v-for="(toolbar, index) in bottomToolbars" :key="index">
      <g
        class="cursor-pointer toolbar group"
        :transform="`translate(${viewBox.width / 2 - (bottomToolbars.length * iconSize + (bottomToolbars.length - 1) * gap) / 2 + index * (iconSize + gap)}, ${viewBox.height - iconSize - 20})`"
        @click="toolbar.onClick"
      >
        <Icon :icon="toolbar.icon" />
      </g>
    </template>
  </template>
</template>
