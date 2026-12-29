import { describe, expect, it } from 'vitest'
import { buildCandies, evaluate, placeValues, sayOutcome } from '../src/lib/math'
import { createQuestion, type Level, type Question } from '../src/lib/quiz'
import { SONGS } from '../src/lib/songs'

describe('evaluate', () => {
  it.each([
    [3, '+', 5, 8, 0],
    [3, '-', 5, -2, 0],
    [6, '×', 7, 42, 0],
    [7, '÷', 2, 3, 1],
    [-7, '÷', 2, -4, 1],
  ] as const)('%i %s %i', (a, op, b, value, remainder) => {
    expect(evaluate(a, op, b)).toEqual({ ok: true, outcome: { value, remainder } })
  })
  it('rejects impossible input', () => {
    expect(evaluate(4, '÷', 0)).toEqual({ ok: false, reason: 'divide-by-zero' })
    expect(evaluate(99_999_999, '×', 2)).toEqual({ ok: false, reason: 'too-big' })
  })
  it('speaks remainders and negatives', () => {
    expect(sayOutcome({ value: 3, remainder: 1 })).toBe('3，余1')
    expect(sayOutcome({ value: -2, remainder: 0 })).toBe('负2')
  })
})

describe('buildCandies', () => {
  const count = (kind: string, ...args: Parameters<typeof buildCandies>) =>
    buildCandies(...args)?.flatMap((group) => group.candies).filter((item) => item === kind).length
  it('marks eaten and missing candies', () => {
    expect(count('solid', 5, '-', 2, null)).toBe(3)
    expect(count('eaten', 5, '-', 2, null)).toBe(2)
    expect(count('missing', 3, '-', 5, null)).toBe(2)
  })
  it('hides the division answer until solved', () => {
    expect(buildCandies(8, '÷', 2, null)).toHaveLength(1)
    expect(buildCandies(7, '÷', 2, { value: 3, remainder: 1 })).toHaveLength(3)
  })
  it('gives up on big numbers', () => expect(buildCandies(99, '+', 1, null)).toBeNull())
})

it('splits place values', () => {
  expect(placeValues(305).map(({ label, digit }) => `${digit}${label}`)).toEqual(['3百', '0十', '5个'])
})

it.each<[Level, number]>([['ten', 10], ['twenty', 20], ['times', 81]])('quiz level %s stays in range', (level, limit) => {
  let previous: Question | null = null
  for (let i = 0; i < 500; i += 1) {
    const question = createQuestion(level, previous)
    const result = evaluate(question.a, question.op, question.b)
    if (!result.ok) throw new Error('unsolvable question')
    expect(result.outcome.remainder).toBe(0)
    expect(result.outcome.value).toBeGreaterThan(0)
    expect(result.outcome.value).toBeLessThanOrEqual(limit)
    expect(question).not.toEqual(previous)
    previous = question
  }
})

it('songs match their phrases', () => {
  expect(SONGS.map((song) => song.notes)).toEqual([
    ['1155665', '4433221', '5544332', '5544332', '1155665', '4433221'].join(''),
    ['1231', '1231', '345', '345', '565431', '565431', '101', '101'].join(''),
    ['3212333', '222', '355', '3212333', '22321'].join(''),
  ])
})
