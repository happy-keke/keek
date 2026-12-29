import { readonly, ref } from 'vue'

export type SoundPack = 'xylophone' | 'cat' | 'bubble' | 'robot'

export const SOUND_PACKS: Record<SoundPack, string> = {
  xylophone: '木琴',
  cat: '小猫',
  bubble: '泡泡',
  robot: '机器人',
}

// iOS 17+ : lets Web Audio play even when the iPad is in silent mode.
interface NavigatorWithAudioSession extends Navigator {
  audioSession?: { type: string }
}

// Index = digit. 0 is the low "so", 1-9 climb the C major scale.
const DIGIT_FREQUENCIES = [392, 523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66]

const PACK_KEY = 'keek.pack'
const VOICE_KEY = 'keek.voice'

export function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeSetting(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Private browsing: settings simply do not persist.
  }
}

function isPack(value: string | null): value is SoundPack {
  return value !== null && value in SOUND_PACKS
}

const savedPack = readSetting(PACK_KEY)
const pack = ref<SoundPack>(isPack(savedPack) ? savedPack : 'xylophone')
const voiceOn = ref(readSetting(VOICE_KEY) !== 'off')

let context: AudioContext | null = null
let output: AudioNode | null = null
let noise: AudioBuffer | null = null

interface Tone {
  frequency: number
  type?: OscillatorType
  at?: number
  duration?: number
  volume?: number
  glideTo?: number
}

function tone({ frequency, type = 'sine', at = 0, duration = 0.3, volume = 0.3, glideTo }: Tone): void {
  if (!context || !output) return
  const start = context.currentTime + at
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  if (glideTo) oscillator.frequency.exponentialRampToValueAtTime(glideTo, start + duration)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain).connect(output)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

function crunch(at: number, cutoff: number, volume = 0.5): void {
  if (!context || !output || !noise) return
  const start = context.currentTime + at
  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const gain = context.createGain()
  source.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.value = cutoff
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11)
  source.connect(filter).connect(gain).connect(output)
  source.start(start)
  source.stop(start + 0.12)
}

function meow(frequency: number): void {
  if (!context || !output) return
  const start = context.currentTime
  const oscillator = context.createOscillator()
  const formant = context.createBiquadFilter()
  const gain = context.createGain()
  oscillator.type = 'sawtooth'
  oscillator.frequency.setValueAtTime(frequency * 0.85, start)
  oscillator.frequency.linearRampToValueAtTime(frequency, start + 0.09)
  oscillator.frequency.linearRampToValueAtTime(frequency * 0.8, start + 0.36)
  formant.type = 'bandpass'
  formant.Q.value = 3
  formant.frequency.setValueAtTime(700, start)
  formant.frequency.linearRampToValueAtTime(2200, start + 0.12)
  formant.frequency.linearRampToValueAtTime(800, start + 0.36)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.7, start + 0.05)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.38)
  oscillator.connect(formant).connect(gain).connect(output)
  oscillator.start(start)
  oscillator.stop(start + 0.4)
}

function playNote(frequency: number): void {
  switch (pack.value) {
    case 'xylophone':
      tone({ frequency, duration: 0.55, volume: 0.4 })
      tone({ frequency: frequency * 4, duration: 0.12, volume: 0.1 })
      break
    case 'cat':
      meow(frequency)
      break
    case 'bubble':
      tone({ frequency: frequency * 0.6, glideTo: frequency * 1.5, duration: 0.14, volume: 0.45 })
      break
    case 'robot':
      tone({ frequency: frequency / 2, type: 'square', duration: 0.16, volume: 0.13 })
      tone({ frequency, type: 'square', at: 0.05, duration: 0.12, volume: 0.07 })
      break
  }
}

function resume(): void {
  // iOS may leave the context "interrupted" after speech, a call or an app switch.
  if (context && context.state !== 'running') void context.resume().catch(() => undefined)
}

function buildContext(): void {
  const previous = context
  context = new AudioContext()
  const compressor = context.createDynamicsCompressor()
  compressor.connect(context.destination)
  output = compressor
  noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.2), context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1
  clock = null
  if (previous) void previous.close().catch(() => undefined)
}

/** One second of silence as a WAV blob URL. */
function createSilentTrack(): string {
  const rate = 8000
  const view = new DataView(new ArrayBuffer(44 + rate * 2))
  const text = (offset: number, value: string): void => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i))
  }
  text(0, 'RIFF')
  view.setUint32(4, 36 + rate * 2, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, rate * 2, true)
  return URL.createObjectURL(new Blob([view], { type: 'audio/wav' }))
}

// A playing <audio> element moves the page to the media channel,
// so the iPad mute switch no longer silences Web Audio.
let mediaChannel: HTMLAudioElement | null = null

function holdMediaChannel(): void {
  if (navigator.maxTouchPoints === 0) return
  if (!mediaChannel) {
    mediaChannel = new Audio(createSilentTrack())
    mediaChannel.loop = true
  }
  if (mediaChannel.paused) void mediaChannel.play().catch(() => undefined)
}

let clock: { wall: number; audio: number } | null = null

/**
 * Runs when a finger lifts: iOS only accepts audio recovery from touchend/click.
 * If the audio clock has not moved since an earlier tap, the context is dead and is rebuilt.
 */
function revive(): void {
  if (!context) return
  const now = performance.now()
  if (clock && now - clock.wall > 400) {
    if (context.currentTime === clock.audio) buildContext()
    clock = null
  }
  clock ??= { wall: now, audio: context.currentTime }
  resume()
  holdMediaChannel()
}

/** Must be called from a tap handler, otherwise iOS keeps audio locked. */
function unlock(): void {
  if (!context) {
    const session = (navigator as NavigatorWithAudioSession).audioSession
    if (session) session.type = 'playback'
    buildContext()
    for (const type of ['touchend', 'click', 'keydown']) {
      document.addEventListener(type, revive, { capture: true, passive: true })
    }
    document.addEventListener('pointerdown', holdSpeech, { capture: true, passive: true })
    // Registered after revive: recovering the audio must not cut off the speech.
    for (const type of ['touchend', 'touchcancel']) {
      document.addEventListener(type, releaseSpeech, { capture: true, passive: true })
    }
    document.addEventListener('visibilitychange', () => {
      clock = null
      if (document.visibilityState === 'visible') {
        resume()
      } else {
        silence()
        mediaChannel?.pause()
      }
    })
  }
  resume()
  holdMediaChannel()
}

// iOS Safari can drop an utterance that is queued right after cancel().
const CANCEL_GAP_MS = 120
const START_TIMEOUT_MS = 1000

// Kept here so the browser cannot garbage-collect an utterance before it is spoken.
let utterance: SpeechSynthesisUtterance | null = null
let speechTimer: number | undefined
let cancelledAt = -Infinity

// Keys react on pointerdown, but iOS only accepts speech once the finger lifts.
let touching = false
let heldText: string | null = null

function holdSpeech(event: PointerEvent): void {
  if (event.pointerType === 'touch') touching = true
}

function releaseSpeech(): void {
  touching = false
  const text = heldText
  heldText = null
  if (text !== null) speak(text)
}

function cancelSpeech(): void {
  window.speechSynthesis.cancel()
  cancelledAt = performance.now()
}

function silence(): void {
  window.clearTimeout(speechTimer)
  utterance = null
  heldText = null
  if ('speechSynthesis' in window) cancelSpeech()
}

function startSpeech(text: string, retry: boolean): void {
  const synth = window.speechSynthesis
  const current = new SpeechSynthesisUtterance(text)
  utterance = current
  current.lang = 'zh-CN'
  current.rate = 0.95
  current.pitch = 1.35
  const voice = synth.getVoices().find((item) => item.lang.replace('_', '-') === 'zh-CN')
  if (voice) current.voice = voice
  let started = false
  current.onstart = current.onend = () => {
    started = true
  }
  synth.speak(current)
  if (!retry) return
  speechTimer = window.setTimeout(() => {
    if (started || synth.speaking || utterance !== current) return
    cancelSpeech()
    speechTimer = window.setTimeout(() => startSpeech(text, false), CANCEL_GAP_MS)
  }, START_TIMEOUT_MS)
}

/** Says only the latest text: a newer call replaces whatever is being said. */
function speak(text: string): void {
  if (!voiceOn.value || !('speechSynthesis' in window)) return
  if (touching) {
    heldText = text
    return
  }
  const synth = window.speechSynthesis
  window.clearTimeout(speechTimer)
  if (synth.speaking || synth.pending) cancelSpeech()
  else if (performance.now() - cancelledAt >= CANCEL_GAP_MS) {
    // Speaking inside the tap itself is what unlocks speech on iOS.
    startSpeech(text, true)
    return
  }
  speechTimer = window.setTimeout(() => startSpeech(text, true), CANCEL_GAP_MS)
}

function setPack(next: SoundPack): void {
  pack.value = next
  writeSetting(PACK_KEY, next)
}

function toggleVoice(): void {
  voiceOn.value = !voiceOn.value
  writeSetting(VOICE_KEY, voiceOn.value ? 'on' : 'off')
  if (!voiceOn.value) silence()
}

const effects = {
  digit: (digit: number): void => {
    resume()
    playNote(DIGIT_FREQUENCIES[digit % 10])
  },
  /** Rising pentatonic scale used while counting candies. */
  count: (step: number): void => {
    resume()
    const scale = [0, 2, 4, 7, 9]
    const index = (step - 1) % 15
    playNote(440 * 2 ** ((scale[index % 5] + 12 * Math.floor(index / 5)) / 12))
  },
  operator: (): void => {
    resume()
    tone({ frequency: 180, glideTo: 90, duration: 0.18, volume: 0.6 })
    tone({ frequency: 520, type: 'triangle', at: 0.04, duration: 0.1, volume: 0.2 })
  },
  erase: (): void => {
    resume()
    tone({ frequency: 700, glideTo: 220, duration: 0.18, volume: 0.35 })
  },
  munch: (): void => {
    resume()
    for (const [index, at] of [0, 0.17, 0.34, 0.51].entries()) crunch(at, index % 2 ? 900 : 1500)
  },
  tada: (): void => {
    resume()
    for (const [index, frequency] of [523.25, 659.25, 783.99, 1046.5].entries()) {
      tone({ frequency, type: 'triangle', at: index * 0.08, duration: 0.45, volume: 0.28 })
    }
  },
  fanfare: (): void => {
    resume()
    for (const [index, frequency] of [523.25, 523.25, 523.25, 698.46, 880, 783.99, 880, 1046.5].entries()) {
      tone({ frequency, type: 'triangle', at: index * 0.12, duration: 0.4, volume: 0.3 })
    }
  },
  oops: (): void => {
    resume()
    tone({ frequency: 330, glideTo: 250, type: 'triangle', duration: 0.25, volume: 0.35 })
    tone({ frequency: 250, glideTo: 130, type: 'triangle', at: 0.24, duration: 0.45, volume: 0.35 })
  },
  giggle: (): void => {
    resume()
    for (let i = 0; i < 6; i += 1) {
      const frequency = 620 + (i % 2) * 130 + i * 25
      tone({ frequency, glideTo: frequency * 1.3, type: 'triangle', at: i * 0.09, duration: 0.08, volume: 0.35 })
    }
  },
}

export function useSound() {
  return {
    pack: readonly(pack),
    voiceOn: readonly(voiceOn),
    unlock,
    speak,
    silence,
    setPack,
    toggleVoice,
    ...effects,
  }
}
