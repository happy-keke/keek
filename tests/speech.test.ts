import { afterEach, beforeEach, expect, it, vi } from 'vitest'

class FakeUtterance {
  onstart: (() => void) | null = null
  onend: (() => void) | null = null
  constructor(public text: string) {}
}

/** Like iOS Safari at its worst: loses anything queued right after cancel(). */
class FakeSynth {
  speaking = false
  pending = false
  heard: string[] = []
  ignoreNext = false
  private cancelledAt = -Infinity
  getVoices = () => []
  cancel(): void {
    this.speaking = false
    this.cancelledAt = performance.now()
  }
  speak(utterance: FakeUtterance): void {
    if (this.ignoreNext || performance.now() - this.cancelledAt < 50) {
      this.ignoreNext = false
      return
    }
    this.speaking = true
    this.heard.push(utterance.text)
    utterance.onstart?.()
  }
}

let synth: FakeSynth

async function load() {
  const { useSound } = await import('../src/composables/useSound')
  return useSound()
}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  synth = new FakeSynth()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('speaks inside the tap when nothing is being said', async () => {
  const sound = await load()
  sound.speak('你好')
  expect(synth.heard).toEqual(['你好'])
})

it('is heard after interrupting, and quick taps only say the latest number', async () => {
  const sound = await load()
  sound.speak('你好')
  sound.speak('1')
  sound.speak('12')
  vi.advanceTimersByTime(3000)
  expect(synth.heard).toEqual(['你好', '12'])
})

it('tries once more when speech never starts', async () => {
  const sound = await load()
  synth.ignoreNext = true
  sound.speak('5')
  vi.advanceTimersByTime(3000)
  expect(synth.heard).toEqual(['5'])
})

it('silence also drops speech that is still waiting', async () => {
  const sound = await load()
  sound.speak('你好')
  sound.speak('1')
  sound.silence()
  vi.advanceTimersByTime(3000)
  expect(synth.heard).toEqual(['你好'])
})
