import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { CommonObject, createObject, trackEvent, type TangramType } from '@/shared/lib'

export const useCanvasStore = defineStore('canvas', () => {
  const viewBox = ref({ x: 0, y: 0, width: 1980, height: 1080 })

  const tangramSize = ref(500)
  const defaultTangramOptions = computed(() => ({
    max: tangramSize.value / 2,
    mid: tangramSize.value / 4,
    min: tangramSize.value / 8,
    ws: tangramSize.value / 4 + tangramSize.value / 8,
  }))

  const gap = ref(10) // 정답, 칠교놀이 사이 간격
  const snapDistance = ref(20) //50
  const isAnswerPreview = ref(false)
  const width = ref(0)
  const height = ref(0)

  // puzzle: 정답영역 + 문제영역 분할 / playground: 정사각형 자유 놀이판
  const mode = ref<'puzzle' | 'playground'>('puzzle')

  // 칠교 7조각의 초기 배치 중심 — 모드에 따라 다름
  const tangramCenter = computed(() => {
    if (mode.value === 'playground') {
      return { cx: viewBox.value.width / 2, cy: viewBox.value.height / 2 }
    }
    // puzzle: 우측 문제영역(viewBox.width/2 ~ width) 의 중심
    return {
      cx: (viewBox.value.width * 3) / 4 + gap.value / 2,
      cy: viewBox.value.height / 2,
    }
  })

  const originalObjects = ref<CommonObject[]>([])
  const objects = ref<CommonObject[]>([])
  const selectedObjects = ref<CommonObject[]>([])
  // 이동/회전/반전 같은 "조작 완료" 이벤트 카운터 (정답률 재계산 트리거용)
  const actionCount = ref(0)

  // 세션 메트릭 (GA 이벤트 용) — 퍼즐 시작 시 reset
  const sessionStartedAt = ref<number | null>(null)
  const moveCount = ref(0)
  const rotateCount = ref(0)
  const flipCount = ref(0)
  const hintUsedCount = ref(0)
  // GA 이벤트에서 참조할 현재 퍼즐/점수 (type import 회피를 위해 primitive 로 저장)
  // key 는 공식 도안에만 있다(번역 키). title 은 화면 표시용으로 이미 해석된 제목.
  const currentPuzzle = ref<{
    id: number
    key: string | null
    title: string
    difficulty: number
  } | null>(null)
  const currentScore = ref(0) // 0~100

  const notifyActionEnd = (kind: 'move' | 'rotate' | 'flip' = 'move') => {
    actionCount.value++
    if (kind === 'move') moveCount.value++
    else if (kind === 'rotate') rotateCount.value++
    else if (kind === 'flip') flipCount.value++
  }

  const startSession = () => {
    sessionStartedAt.value = Date.now()
    moveCount.value = 0
    rotateCount.value = 0
    flipCount.value = 0
    hintUsedCount.value = 0
    actionCount.value = 0
  }

  const getElapsedSec = () => {
    if (!sessionStartedAt.value) return 0
    return Math.round((Date.now() - sessionStartedAt.value) / 1000)
  }

  /**
   * 정답 미리보기를 켜고 끈다.
   * 켜지는 순간만 힌트로 센다 — 끄기까지 세면 같은 힌트가 두 번 잡힌다.
   * 캔버스 툴바와 오른쪽 설정 패널이 같은 동작을 쓰도록 스토어가 들고 있다.
   */
  const toggleAnswerPreview = () => {
    const willEnable = !isAnswerPreview.value
    isAnswerPreview.value = willEnable
    if (!willEnable || !currentPuzzle.value) return

    hintUsedCount.value++
    trackEvent('hint_toggled', {
      tangram_id: currentPuzzle.value.id,
      key: currentPuzzle.value.key ?? '',
      difficulty: currentPuzzle.value.difficulty,
      current_score: currentScore.value,
      time_since_start_sec: getElapsedSec(),
    })
  }

  const tangramInit = () => {
    const tangrams: TangramType[] = [
      'tangram01',
      'tangram02',
      'tangram03',
      'tangram04',
      'tangram05',
      'tangram06',
      'tangram07',
    ]

    for (const tangram of tangrams) {
      createObject('tangram', { tangramType: tangram })
    }
  }

  const removeElementById = (id: string) => {
    objects.value = objects.value.filter((object) => object.id !== id)
    selectedObjects.value = selectedObjects.value.filter((object) => object.id !== id)
  }

  return {
    tangramSize,
    defaultTangramOptions,
    width,
    height,
    viewBox,
    gap,
    snapDistance,
    objects,
    originalObjects,
    selectedObjects,
    isAnswerPreview,
    toggleAnswerPreview,
    tangramInit,
    removeElementById,
    actionCount,
    notifyActionEnd,
    sessionStartedAt,
    moveCount,
    rotateCount,
    flipCount,
    hintUsedCount,
    currentPuzzle,
    currentScore,
    startSession,
    getElapsedSec,
    mode,
    tangramCenter,
  }
})
