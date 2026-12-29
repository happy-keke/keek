export type Operator = '+' | '-' | '×' | '÷'

export interface Outcome {
  value: number
  remainder: number
}

export type Evaluation =
  | { ok: true; outcome: Outcome }
  | { ok: false; reason: 'divide-by-zero' | 'too-big' }

const MAX_VALUE = 99_999_999

const OPERATOR_WORDS: Record<Operator, string> = {
  '+': '加',
  '-': '减',
  '×': '乘',
  '÷': '除以',
}

export function evaluate(a: number, op: Operator, b: number): Evaluation {
  if (op === '÷') {
    if (b === 0) return { ok: false, reason: 'divide-by-zero' }
    // Floor division keeps the remainder non-negative (b is always positive here).
    const value = Math.floor(a / b)
    return { ok: true, outcome: { value, remainder: a - value * b } }
  }
  const value = op === '+' ? a + b : op === '-' ? a - b : a * b
  if (Math.abs(value) > MAX_VALUE) return { ok: false, reason: 'too-big' }
  return { ok: true, outcome: { value, remainder: 0 } }
}

export function sayNumber(value: number): string {
  return value < 0 ? `负${-value}` : `${value}`
}

export function sayOperator(op: Operator): string {
  return OPERATOR_WORDS[op]
}

export function sayOutcome({ value, remainder }: Outcome): string {
  return remainder > 0 ? `${sayNumber(value)}，余${remainder}` : sayNumber(value)
}

export type CandyKind = 'solid' | 'alt' | 'eaten' | 'missing'

export interface CandyGroup {
  plate: boolean
  candies: CandyKind[]
}

const MAX_CANDIES = 50

function fill(count: number, kind: CandyKind): CandyKind[] {
  return Array.from({ length: count }, () => kind)
}

/** Turn an equation into countable candies; null means "too many to draw". */
export function buildCandies(
  a: number,
  op: Operator | null,
  b: number | null,
  outcome: Outcome | null,
): CandyGroup[] | null {
  if (a < 0) return null
  const single = (): CandyGroup[] | null =>
    a <= MAX_CANDIES ? [{ plate: false, candies: fill(a, 'solid') }] : null

  if (op === null || b === null) return single()

  if (op === '+') {
    if (a + b > MAX_CANDIES) return null
    return [
      { plate: false, candies: fill(a, 'solid') },
      { plate: false, candies: fill(b, 'alt') },
    ]
  }
  if (op === '-') {
    if (Math.max(a, b) > MAX_CANDIES) return null
    const eaten = Math.min(a, b)
    return [
      {
        plate: false,
        candies: [...fill(a - eaten, 'solid'), ...fill(eaten, 'eaten'), ...fill(b - eaten, 'missing')],
      },
    ]
  }
  if (op === '×') {
    if (a > 10 || a * b > MAX_CANDIES) return null
    return Array.from({ length: a }, () => ({ plate: true, candies: fill(b, 'solid') }))
  }
  // Division stays undivided until the answer is known, so it never spoils a quiz.
  if (outcome === null) return single()
  if (a > MAX_CANDIES || b > 10) return null
  const plates: CandyGroup[] = Array.from({ length: b }, () => ({
    plate: true,
    candies: fill(outcome.value, 'solid'),
  }))
  if (outcome.remainder > 0) plates.push({ plate: false, candies: fill(outcome.remainder, 'alt') })
  return plates
}

export interface PlaceValue {
  label: string
  digit: number
}

export function placeValues(value: number): PlaceValue[] {
  const labels = ['个', '十', '百', '千', '万', '十万', '百万', '千万']
  return [...String(Math.abs(value))]
    .reverse()
    .map((digit, index) => ({ label: labels[index] ?? '', digit: Number(digit) }))
    .reverse()
}
