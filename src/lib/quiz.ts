import type { Operator } from './math'

export type Level = 'ten' | 'twenty' | 'times'

export interface Question {
  a: number
  op: Operator
  b: number
}

function between(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1))
}

function addOrSubtract(limit: number, minTotal: number): Question {
  const total = between(minTotal, limit)
  const part = between(1, total - 1)
  return Math.random() < 0.5
    ? { a: part, op: '+', b: total - part }
    : { a: total, op: '-', b: part }
}

function build(level: Level): Question {
  if (level === 'ten') return addOrSubtract(10, 2)
  if (level === 'twenty') return addOrSubtract(20, 11)
  const x = between(2, 9)
  const y = between(2, 9)
  return Math.random() < 0.5 ? { a: x, op: '×', b: y } : { a: x * y, op: '÷', b: y }
}

/** Never returns the same question twice in a row. */
export function createQuestion(level: Level, previous: Question | null): Question {
  let next = build(level)
  while (previous && next.a === previous.a && next.op === previous.op && next.b === previous.b) {
    next = build(level)
  }
  return next
}
