import { ref } from 'vue'
import { getResourceUrl } from './storage'

// 효과음 — 음원이 있는 소리는 CDN 의 mp3 로, 없는 소리는 Web Audio API 로 합성한다

const MUTED_KEY = 'sound-muted'

// 사생활 보호 모드 등에서 localStorage 가 막혀도 게임은 소리 켠 상태로 동작해야 한다
const readMuted = () => {
  try {
    return localStorage.getItem(MUTED_KEY) === '1'
  } catch {
    return false
  }
}

export const soundMuted = ref(readMuted())

export const toggleSoundMuted = () => {
  soundMuted.value = !soundMuted.value
  try {
    localStorage.setItem(MUTED_KEY, soundMuted.value ? '1' : '0')
  } catch {
    // 저장 실패 시 이번 방문 동안만 유지
  }
}

interface Note {
  freq: number
  /** 지정하면 freq → to 로 미끄러진다 */
  to?: number
  /** 재생 시작 지연(초) */
  at?: number
  duration: number
  type?: OscillatorType
  volume?: number
}

let context: AudioContext | null = null

// 브라우저는 사용자 입력 전에 오디오를 막는다 — 첫 클릭 때 만들고, 멈춰 있으면 깨운다
const getContext = () => {
  if (typeof AudioContext === 'undefined') return null
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
  return context
}

function playNotes(notes: Note[]) {
  if (soundMuted.value) return
  const ac = getContext()
  if (!ac) return

  for (const note of notes) {
    const start = ac.currentTime + (note.at ?? 0)
    const end = start + note.duration
    const osc = ac.createOscillator()
    const gain = ac.createGain()

    osc.type = note.type ?? 'sine'
    osc.frequency.setValueAtTime(note.freq, start)
    if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, end)

    // 0 에서 바로 시작·종료하면 '딱' 하는 잡음이 나서 짧게 올렸다 내린다
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(note.volume ?? 0.15, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)

    osc.connect(gain).connect(ac.destination)
    osc.start(start)
    osc.stop(end + 0.02)
  }
}

// 음원 파일 효과음. 처음 쓸 때 한 번만 받아 두고, 연달아 누르면 겹쳐 들리도록 복제해서 재생한다
const files: Record<string, HTMLAudioElement> = {}

const loadFile = (path: string) => {
  files[path] ??= Object.assign(new Audio(getResourceUrl(path)), { preload: 'auto' })
  return files[path]
}

function playFile(path: string) {
  if (soundMuted.value) return
  const audio = loadFile(path).cloneNode() as HTMLAudioElement
  // 자동재생 차단 등으로 실패해도 게임 진행에는 영향이 없다
  void audio.play().catch(() => {})
}

const SOUND_FILES = {
  flip: 'assets/card_flip.mp3',
  place: 'assets/block-place.mp3',
} as const

/** 첫 조작 때 다운로드를 기다리느라 소리가 늦지 않게 화면 진입 시 미리 받는다 */
export const preloadSfx = (...names: (keyof typeof SOUND_FILES)[]) => {
  names.forEach((name) => loadFile(SOUND_FILES[name]))
}

const PENTATONIC = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568]

export const sfx = {
  flip: () => playFile(SOUND_FILES.flip),
  place: () => playFile(SOUND_FILES.place),
  // 뒤집는 소리 바로 뒤에 이어지도록 살짝 늦춘다
  match: () =>
    playNotes([
      { freq: 784, at: 0.08, duration: 0.14 },
      { freq: 1047, at: 0.17, duration: 0.22 },
    ]),
  // 아이들이 놀라지 않게 낮고 작게
  mismatch: () => playNotes([{ freq: 300, to: 180, at: 0.08, duration: 0.25, volume: 0.08 }]),
  clear: () =>
    playNotes(
      [523, 659, 784, 1047].map((freq, i) => ({ freq, at: 0.35 + i * 0.1, duration: 0.25 })),
    ),
  // 순서 기억 게임의 칸마다 다른 음. 5음계라 어떤 순서로 이어도 거슬리지 않는다
  tone: (index: number) =>
    playNotes([{ freq: PENTATONIC[index % PENTATONIC.length] ?? 523, duration: 0.3, type: 'triangle' }]),
  fail: () => playNotes([{ freq: 220, to: 110, duration: 0.45, type: 'sawtooth', volume: 0.06 }]),
}
