<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { shapeOf, symbolLabelKey, type SudokuSymbolSet } from '../lib/symbols'

/**
 * 한 칸에 들어가는 기호. 모양이면 SVG, 숫자면 글자다.
 *
 * 아이콘 시스템(`shared/ui/Icon`)을 쓰지 않는다 — 그쪽은 파일마다 비동기 로드라
 * 9×9 에서 81개를 띄우면 손해다. 경로가 여섯 개뿐이라 여기 품고 있는 편이 싸다.
 */
interface Props {
  /** 1부터. 0 은 빈 칸이라 이 컴포넌트를 쓰지 않는다 */
  value: number
  set: SudokuSymbolSet
  /** 메모는 한 칸에 여럿이 들어가므로 훨씬 작게 그린다 */
  variant?: 'cell' | 'note'
}
const props = withDefaults(defineProps<Props>(), { variant: 'cell' })

const { t } = useI18n()

const shape = computed(() => (props.set === 'shape' ? shapeOf(props.value) : null))

// 색만으로 구분하지 않지만, 읽어 줄 이름은 따로 필요하다(rules/35)
const label = computed(() => {
  const key = symbolLabelKey(props.value, props.set)
  return key ? t(key) : String(props.value)
})
</script>

<template>
  <svg
    v-if="shape"
    viewBox="0 0 24 24"
    :class="variant === 'note' ? 'h-full w-full' : 'h-[72%] w-[72%]'"
    role="img"
    :aria-label="label"
    :style="{ color: shape.color }"
  >
    <path :d="shape.path" fill="currentColor" />
  </svg>

  <span
    v-else
    class="leading-none font-semibold tabular-nums"
    :class="variant === 'note' ? 'text-[min(2vw,0.6rem)]' : 'text-[min(5vw,1.4rem)]'"
  >
    {{ value }}
  </span>
</template>
