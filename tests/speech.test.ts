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

it('on touch screens, waits for the finger to lift before speaking', async () => {
  const page = new EventTarget()
  const node = { connect: () => undefined }
  const order: string[] = []
  vi.stubGlobal('document', page)
  vi.stubGlobal('navigator', { maxTouchPoints: 0 })
  vi.stubGlobal('AudioContext', class {
    state = 'interrupted'
    sampleRate = 5
    destination = node
    get currentTime() { return performance.now() }
    createDynamicsCompressor = () => node
    createBuffer = () => ({ getChannelData: () => new Float32Array(1) })
    resume = async () => { order.push('resume') }
  })
  const sound = await load()
  sound.unlock()
  order.length = 0
  const say = synth.speak.bind(synth)
  synth.speak = (utterance) => { order.push('speak'); say(utterance) }

  page.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'touch' }))
  sound.speak('5')
  vi.advanceTimersByTime(300)
  expect(synth.heard).toEqual([])
  page.dispatchEvent(new Event('touchend'))
  expect(synth.heard).toEqual(['5'])
  expect(order).toEqual(['resume', 'speak'])

  synth.speaking = false
  page.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'mouse' }))
  sound.speak('6')
  expect(synth.heard).toEqual(['5', '6'])
})
