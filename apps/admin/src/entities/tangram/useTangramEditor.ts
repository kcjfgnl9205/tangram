import { computed, ref } from 'vue'
import { getSymmetricPoints } from '@tangram/shared/canvas'
import { createPieces, findDesignProblem, type TangramPiece } from './lib'

/**
 * 칠교 도안 편집 상태. 일곱 조각을 모두 한 번씩 쓰므로 더하고 빼는 대신 처음부터 다 올려 둔다.
 *
 * 캔버스에는 v-model 이 아니라 이 객체를 그대로 넘긴다 — 끌기는 누르는 순간 바뀐 선택을
 * 바로 읽는데, v-model 은 다음 렌더까지 옛 값을 들고 있어 첫 끌기가 먹지 않는다.
 */
export function useTangramEditor() {
  const pieces = ref<TangramPiece[]>(createPieces())
  const selected = ref<TangramPiece[]>([])

  // 끌면 pieces 의 순서(z-index)가 바뀐다 — 목록은 자리가 흔들리지 않게 이름순으로 둔다
  const pieceList = computed(() => [...pieces.value].sort((a, b) => a.id.localeCompare(b.id)))
  const problem = computed(() => findDesignProblem(pieces.value))

  const rotateBy = (degree: number) =>
    selected.value.forEach((piece) => (piece.rotate = (piece.rotate + degree + 360) % 360))

  // 회전각도 함께 뒤집는다. 그대로 두면 돌려 둔 조각이 엉뚱한 방향으로 튄다
  const flip = (axis: 'horizontal' | 'vertical') =>
    selected.value.forEach((piece) => {
      piece.coordinates = piece.coordinates.map((point) => getSymmetricPoints(point, axis))
      piece.rotate = (360 - piece.rotate) % 360
    })

  const reset = () => {
    pieces.value = createPieces()
    selected.value = []
  }

  return { pieces, selected, pieceList, problem, rotateBy, flip, reset }
}
