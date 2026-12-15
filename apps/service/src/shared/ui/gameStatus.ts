import { inject, onUnmounted, provide, ref, type InjectionKey, type Ref } from 'vue'

/**
 * 무대 위 상태 줄 — 시간·시도처럼 게임이 내내 보여 주는 값.
 * 게임마다 자리를 따로 잡지 않고 GameLayout 이 한 곳에서 그린다.
 */
export interface GameStat {
  /** 라벨은 번역돼 바뀌므로 v-for 키는 따로 둔다 */
  key: string
  label: string
  value: string
}

const GAME_STATUS: InjectionKey<Ref<GameStat[]>> = Symbol('game-status')

/** GameLayout 전용 — 상태 줄 저장소를 만들어 자식에게 연다 */
export function provideGameStatus() {
  const stats = ref<GameStat[]>([])
  provide(GAME_STATUS, stats)
  return stats
}

/**
 * 게임이 상태 줄에 값을 올린다 — 돌려받은 함수로만 쓴다.
 *
 * 떠날 때 비우되 **내가 쓴 값일 때만** 비운다. 판을 다시 시작하면 새 보드가 먼저
 * 붙고 옛 보드가 나중에 떨어지는데, 그때 무턱대고 비우면 새 보드의 시간이 지워진다.
 */
export function useGameStatus() {
  const stats = inject(GAME_STATUS, null) ?? ref<GameStat[]>([])
  let mine: GameStat[] | null = null

  onUnmounted(() => {
    if (stats.value === mine) stats.value = []
  })

  return (next: GameStat[]) => {
    mine = next
    stats.value = next
  }
}
