import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { evaluate, type Operator } from '../src/lib/math'
import { useGameStore } from '../src/stores/game'

const isOperator = (key: string): key is Operator => '+-×÷'.includes(key)

function type(game: ReturnType<typeof useGameStore>, input: string): void {
  for (const key of input) {
    if (key === '=') game.pressEquals()
    else if (key === '<') game.pressErase()
    else if (isOperator(key)) game.pressOperator(key)
    else game.pressDigit(Number(key))
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  setActivePinia(createPinia())
})

describe('calculator', () => {
  it.each([
    ['12+30=', 42],
    ['2+3+4=', 9],
    ['2+3=×4=', 20],
    ['007+1=', 8],
    ['12345+0=', 1234],
    ['19<+2=', 3],
  ])('%s', (input, expected) => {
    const game = useGameStore()
    type(game, input)
    expect(game.outcome?.value).toBe(expected)
  })
  it.each(['7÷2=×', '7÷2×'])('%s keeps the remainder instead of carrying on', (input) => {
    const game = useGameStore()
    type(game, input)
    vi.runAllTimers()
    type(game, '×')
    expect(game.outcome).toEqual({ value: 3, remainder: 1 })
    expect([game.left, game.operator, game.right]).toEqual(['7', '÷', '2'])
    expect(game.message).toContain('还剩 1 个')
    type(game, '8÷2=+1=')
    expect(game.outcome?.value).toBe(5)
  })
  it('recovers from dividing by zero', () => {
    const game = useGameStore()
    type(game, '5÷0=')
    expect(game.failed).toBe(true)
    type(game, '5+1=')
    expect(game.outcome?.value).toBe(6)
  })
  it('typing while chewing starts over without a stale celebration', () => {
    const game = useGameStore()
    type(game, '1+1=7')
    vi.runAllTimers()
    expect([game.left, game.outcome, game.party]).toEqual(['7', null, 0])
  })
})

describe('quiz', () => {
  it('rewards once, then moves on; a wrong answer can be retried', () => {
    const game = useGameStore()
    game.setMode('quiz')
    const first = game.question
    const result = evaluate(first.a, first.op, first.b)
    if (!result.ok) throw new Error('unsolvable question')
    type(game, '99=')
    vi.advanceTimersByTime(700)
    expect([game.stars, game.answer, game.question]).toEqual([0, '', first])
    type(game, `${result.outcome.value}==`)
    vi.advanceTimersByTime(700)
    type(game, '=')
    expect([game.stars, game.solved]).toEqual([1, true])
    vi.advanceTimersByTime(3500)
    expect(game.solved).toBe(false)
    expect(game.question).not.toEqual(first)
  })
  it('leaving during a check does not award a star', () => {
    const game = useGameStore()
    game.setMode('quiz')
    const { a, op, b } = game.question
    const result = evaluate(a, op, b)
    if (!result.ok) throw new Error('unsolvable question')
    type(game, `${result.outcome.value}=`)
    game.setMode('calc')
    vi.runAllTimers()
    expect([game.stars, game.mood]).toEqual([0, 'idle'])
  })
})

it('music follows the song and celebrates at the end', () => {
  const game = useGameStore()
  game.setMode('music')
  type(game, '9')
  expect(game.songStep).toBe(0)
  type(game, game.song?.notes ?? '')
  vi.advanceTimersByTime(600)
  expect([game.nextNote, game.party]).toEqual([null, 1])
})
