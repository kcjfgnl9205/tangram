import { watch } from 'vue'
import { useModalStore } from '@/shared/stores'
import ConfirmModal from './ConfirmModal.vue'

export interface ConfirmOptions {
  title?: string
  description?: string
  confirmText?: string
  cancelText?: string
  /** 되돌릴 수 없는 동작은 danger */
  variant?: 'danger' | 'primary'
}

/**
 * 되돌릴 수 없는 동작 앞에서 한 번 묻는다.
 *
 * 브라우저 기본 `confirm()` 을 대신한다. 기본 대화상자는 OS 모양 그대로라
 * 화면에서 혼자 튀고, 문구를 꾸밀 수도 없고, 탭 전체를 멈춘다.
 *
 * 콜백이 아니라 약속(Promise)을 돌려주므로 호출부가 평평하게 읽힌다:
 *
 * ```ts
 * const confirm = useConfirm()
 * if (!(await confirm({ title: '삭제할까요?', variant: 'danger' }))) return
 * await remove(id)
 * ```
 */
export function useConfirm() {
  const modalStore = useModalStore()

  return (options: ConfirmOptions = {}): Promise<boolean> =>
    new Promise((resolve) => {
      let settled = false
      const settle = (answer: boolean) => {
        if (settled) return
        settled = true
        resolve(answer)
      }

      const id = modalStore.onOpen(ConfirmModal, {
        ...options,
        onConfirm: () => settle(true),
      })

      // 같은 확인창이 이미 떠 있으면 스토어가 새 창을 무시한다.
      // 그때 약속을 안 풀면 호출부가 영영 멈추므로 '아니오'로 끝낸다.
      if (id === null) {
        settle(false)
        return
      }

      /*
       * 취소 버튼·X·Esc 는 모두 onConfirm 을 거치지 않고 창만 닫는다.
       * 셋을 따로 받지 않고 **창이 닫히는 것**을 보고 '아니오'로 푼다 —
       * 닫는 길이 하나 늘어도 여기는 고치지 않아도 된다.
       */
      const stop = watch(
        () => modalStore.modals.find((m) => m.id === id)?.visible === true,
        (open) => {
          if (open) return
          stop()
          settle(false)
        },
      )
    })
}
