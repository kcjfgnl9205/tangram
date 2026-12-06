/**
 * 카드 뒤집기 전용 스타일 조각.
 *
 * 단색 면 + 굵은 먹색 테두리 + 번짐 없는 아래쪽 그림자로 통일한다.
 * 그라데이션·흐린 그림자는 쓰지 않는다 — 어린이용 게임답게 윤곽이 또렷해야 눌러야 할 곳이 보인다.
 * (Tailwind 는 .ts 안의 완성된 클래스 문자열도 읽는다. 문자열을 조립하지 말고 통째로 쓴다)
 */
export const kid = {
  panel: 'rounded-3xl border-2 border-ink bg-white shadow-[0_5px_0_var(--color-ink)]',

  /** 라디오 칩의 보이는 면. 고르면 눌린 것처럼 내려앉고 하늘색이 된다 */
  chip: 'grid min-h-14 place-items-center gap-1.5 rounded-2xl border-2 border-ink bg-white px-6 py-3 text-heading-sm font-bold text-ink shadow-[0_4px_0_var(--color-ink)] transition-transform duration-150 active:translate-y-0.5 peer-checked:translate-y-1 peer-checked:bg-sky-200 peer-checked:shadow-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink',

  btn: 'inline-flex cursor-pointer min-h-14 items-center justify-center rounded-full border-2 border-ink px-8 text-heading-sm font-extrabold text-ink shadow-[0_5px_0_var(--color-ink)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-1 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500 disabled:shadow-none',
  btnPrimary: 'bg-tan-3',
  btnSecondary: 'bg-white',

  pill: 'rounded-full border-2 border-ink bg-white px-4 py-1.5 text-body-md font-bold text-ink',

  input:
    'w-full min-h-12 rounded-2xl border-2 border-ink bg-white px-4 text-body-lg text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:bg-neutral-100',
} as const
