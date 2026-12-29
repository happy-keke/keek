import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { readSetting, useSound, writeSetting } from '../composables/useSound'
import {
  buildCandies,
  evaluate,
  sayNumber,
  sayOperator,
  sayOutcome,
  type Operator,
  type Outcome,
} from '../lib/math'
import { createQuestion, type Level, type Question } from '../lib/quiz'
import { SONGS, type Song } from '../lib/songs'

export type Mode = 'calc' | 'quiz' | 'music'
export type Mood = 'idle' | 'chew' | 'happy' | 'oops' | 'giggle'

const MAX_DIGITS = 4
const CHEW_MS = 680
const STARS_KEY = 'keek.stars'
const PRAISES = ['答对啦！', '太棒了！', '真厉害！', '好聪明呀！'] as const

function loadStars(): number {
  const value = Number(readSetting(STARS_KEY))
  return Number.isInteger(value) && value > 0 ? value : 0
}

export const useGameStore = defineStore('game', () => {
  const sound = useSound()

  const mode = ref<Mode>('calc')
  const mood = ref<Mood>('idle')
  const message = ref('')
  const party = ref(0)

  // Calculator: operands stay strings while they are being typed.
  const left = ref('')
  const operator = ref<Operator | null>(null)
  const right = ref('')
  const outcome = ref<Outcome | null>(null)
  const failed = ref(false)

  // Quiz
  const level = ref<Level>('ten')
  const question = ref<Question>(createQuestion('ten', null))
  const answer = ref('')
  const solved = ref(false)
  const stars = ref(loadStars())

  // Music
  const song = ref<Song | null>(SONGS[0])
  const songStep = ref(0)
  const played = ref<number[]>([])

  let moodTimer: number | undefined
  let stepTimer: number | undefined

  const chewing = computed(() => mood.value === 'chew')

  const nextNote = computed<number | null>(() => {
    if (mode.value !== 'music' || !song.value) return null
    const note = song.value.notes[songStep.value]
    return note === undefined ? null : Number(note)
  })

  const candies = computed(() => {
    if (mode.value === 'music') return null
    if (mode.value === 'quiz') {
      const { a, op, b } = question.value
      const result = solved.value ? evaluate(a, op, b) : null
      return buildCandies(a, op, b, result?.ok ? result.outcome : null)
    }
    if (left.value === '' || failed.value) return null
    return buildCandies(
      Number(left.value),
      operator.value,
      right.value === '' ? null : Number(right.value),
      chewing.value ? null : outcome.value,
    )
  })

  function setMood(next: Mood, duration = 0): void {
    window.clearTimeout(moodTimer)
    mood.value = next
    if (duration > 0) moodTimer = window.setTimeout(() => (mood.value = 'idle'), duration)
  }

  function later(action: () => void, delay: number): void {
    window.clearTimeout(stepTimer)
    stepTimer = window.setTimeout(action, delay)
  }

  function resetCalc(): void {
    window.clearTimeout(stepTimer)
    left.value = ''
    operator.value = null
    right.value = ''
    outcome.value = null
    failed.value = false
    message.value = ''
    setMood('idle')
  }

  function appendDigit(current: string, digit: number): string {
    if (current.length >= MAX_DIGITS) return current
    return current === '0' ? `${digit}` : `${current}${digit}`
  }

  function celebrate(): void {
    party.value += 1
  }

  // --- Calculator ---
  function calcDigit(digit: number): void {
    if (outcome.value || failed.value) resetCalc()
    if (operator.value === null) {
      left.value = appendDigit(left.value, digit)
      sound.speak(left.value)
    } else {
      right.value = appendDigit(right.value, digit)
      sound.speak(right.value)
    }
  }

  function fail(text: string): void {
    failed.value = true
    message.value = text
    setMood('oops', 2200)
    sound.oops()
    sound.speak(text)
  }

  function compute(): Outcome | null {
    if (operator.value === null || right.value === '') return null
    const result = evaluate(Number(left.value), operator.value, Number(right.value))
    if (!result.ok) {
      fail(result.reason === 'divide-by-zero' ? '0 个盘子，没法分呀！' : '数字太大，吃不下啦！')
      return null
    }
    outcome.value = result.outcome
    return result.outcome
  }

  function calcOperator(next: Operator): void {
    if (failed.value) resetCalc()
    if (left.value === '') left.value = '0'
    // Chain: "2 + 3 +" becomes "5 +".
    if (!outcome.value && right.value !== '' && !compute()) return
    if (outcome.value && outcome.value.remainder > 0) {
      // Carrying only the quotient would silently drop the remainder: 7 ÷ 2 × 2 is not 6.
      sound.operator()
      if (chewing.value) return
      message.value = `还剩 ${outcome.value.remainder} 个，不能接着算，按数字算新的吧`
      sound.speak(message.value)
      return
    }
    if (outcome.value) {
      const carried = String(outcome.value.value)
      resetCalc()
      left.value = carried
    }
    operator.value = next
    sound.operator()
    sound.speak(sayOperator(next))
  }

  function calcEquals(): void {
    const result = outcome.value || failed.value ? null : compute()
    if (!result) {
      if (!failed.value) sound.operator()
      return
    }
    const spoken = `${sayNumber(Number(left.value))}${sayOperator(operator.value ?? '+')}${right.value}`
    setMood('chew')
    sound.munch()
    later(() => {
      setMood('happy', 1800)
      sound.tada()
      celebrate()
      if (result.value < 0) message.value = `不够减，还差 ${-result.value} 个`
      else if (result.remainder > 0) message.value = `分不完，还剩 ${result.remainder} 个`
      sound.speak(`${spoken}等于${sayOutcome(result)}`)
    }, CHEW_MS)
  }

  function calcErase(): void {
    sound.erase()
    if (outcome.value || failed.value) resetCalc()
    else if (right.value !== '') right.value = right.value.slice(0, -1)
    else if (operator.value !== null) operator.value = null
    // A negative carried result is removed as a whole.
    else left.value = left.value.startsWith('-') ? '' : left.value.slice(0, -1)
  }

  // --- Quiz ---
  function askQuestion(): void {
    const { a, op, b } = question.value
    sound.speak(`${a}${sayOperator(op)}${b}，等于几？`)
  }

  function newQuestion(): void {
    window.clearTimeout(stepTimer)
    question.value = createQuestion(level.value, question.value)
    answer.value = ''
    solved.value = false
    message.value = ''
    setMood('idle')
    askQuestion()
  }

  function setLevel(next: Level): void {
    level.value = next
    sound.operator()
    newQuestion()
  }

  function checkAnswer(): void {
    if (solved.value || chewing.value) return
    if (answer.value === '') {
      askQuestion()
      return
    }
    setMood('chew')
    sound.munch()
    later(() => {
      const { a, op, b } = question.value
      const result = evaluate(a, op, b)
      if (result.ok && Number(answer.value) === result.outcome.value) {
        solved.value = true
        stars.value += 1
        writeSetting(STARS_KEY, String(stars.value))
        const milestone = stars.value % 5 === 0
        const praise = milestone
          ? `哇！${stars.value} 颗星星啦！`
          : PRAISES[Math.floor(Math.random() * PRAISES.length)]
        message.value = praise
        setMood('happy', 2400)
        if (milestone) sound.fanfare()
        else sound.tada()
        celebrate()
        sound.speak(praise)
        later(newQuestion, milestone ? 3400 : 2600)
      } else {
        answer.value = ''
        message.value = '差一点点，数数糖果再试试'
        setMood('oops', 1600)
        sound.oops()
        sound.speak('差一点点，再试试')
      }
    }, CHEW_MS)
  }

  // --- Music ---
  function musicDigit(digit: number): void {
    // Speech ducks or interrupts the instrument on iPad.
    sound.silence()
    played.value = [...played.value, digit].slice(-7)
    setMood('giggle', 260)
    if (nextNote.value !== digit) return
    songStep.value += 1
    if (nextNote.value === null && song.value) {
      message.value = `《${song.value.title}》弹完啦！`
      later(() => {
        setMood('happy', 2400)
        sound.fanfare()
        celebrate()
        sound.speak('弹得真好听！')
      }, 500)
    }
  }

  function setSong(next: Song | null): void {
    window.clearTimeout(stepTimer)
    song.value = next
    songStep.value = 0
    played.value = []
    message.value = ''
  }

  // --- Shared input ---
  function pressDigit(digit: number): void {
    sound.digit(digit)
    if (mode.value === 'calc') calcDigit(digit)
    else if (mode.value === 'music') musicDigit(digit)
    else if (!solved.value && !chewing.value) {
      message.value = ''
      answer.value = appendDigit(answer.value, digit)
      sound.speak(answer.value)
    }
  }

  function pressOperator(next: Operator): void {
    if (mode.value === 'calc') calcOperator(next)
  }

  function pressEquals(): void {
    if (mode.value === 'calc') calcEquals()
    else if (mode.value === 'quiz') checkAnswer()
    else sound.operator()
  }

  function pressErase(): void {
    if (mode.value === 'calc') {
      calcErase()
      return
    }
    sound.erase()
    if (mode.value === 'music') played.value = played.value.slice(0, -1)
    else if (!solved.value && !chewing.value) answer.value = answer.value.slice(0, -1)
  }

  function pressClear(): void {
    sound.erase()
    if (mode.value === 'calc') resetCalc()
    else if (mode.value === 'music') setSong(song.value)
    else if (!solved.value && !chewing.value) answer.value = ''
  }

  function setMode(next: Mode): void {
    if (mode.value === next) return
    resetCalc()
    mode.value = next
    sound.operator()
    if (next === 'quiz') newQuestion()
    else if (next === 'music') {
      setSong(song.value)
      sound.speak('跟着发光的按钮，一起弹琴吧')
    } else sound.speak('算一算')
  }

  function tickle(): void {
    sound.giggle()
    // Never interrupt a running calculation.
    if (!chewing.value) setMood('giggle', 800)
  }

  return {
    mode, mood, message, party, left, operator, right, outcome, failed,
    level, question, answer, solved, stars,
    song, songStep, played, nextNote, candies, chewing,
    pressDigit, pressOperator, pressEquals, pressErase, pressClear,
    setMode, setLevel, setSong, newQuestion, tickle,
  }
})
