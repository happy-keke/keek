<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useGameStore } from '../stores/game'

const game = useGameStore()
const { mode, left, operator, right, outcome, failed, question, answer, chewing, played, mood } =
  storeToRefs(game)

interface Token {
  key: string
  text: string
  tone: 'number' | 'operator' | 'result' | 'slot'
}

function pretty(value: string | number): string {
  return String(value).replace('-', '−')
}

const tokens = computed<Token[]>(() => {
  if (mode.value === 'music') {
    return played.value.map((note, index) => ({ key: `n${index}`, text: `${note}`, tone: 'number' }))
  }
  if (mode.value === 'quiz') {
    const { a, op, b } = question.value
    return [
      { key: 'a', text: `${a}`, tone: 'number' },
      { key: 'op', text: pretty(op), tone: 'operator' },
      { key: 'b', text: `${b}`, tone: 'number' },
      { key: 'eq', text: '=', tone: 'operator' },
      answer.value === ''
        ? { key: 'slot', text: '?', tone: 'slot' }
        : { key: 'answer', text: answer.value, tone: 'result' },
    ]
  }
  const list: Token[] = [{ key: 'a', text: pretty(left.value || '0'), tone: 'number' }]
  if (operator.value) list.push({ key: 'op', text: pretty(operator.value), tone: 'operator' })
  if (right.value !== '') list.push({ key: 'b', text: right.value, tone: 'number' })
  if (outcome.value || failed.value) {
    list.push({ key: 'eq', text: '=', tone: 'operator' })
    if (failed.value) list.push({ key: 'slot', text: '?', tone: 'slot' })
    else if (outcome.value && !chewing.value) {
      list.push({ key: 'result', text: pretty(outcome.value.value), tone: 'result' })
      if (outcome.value.remainder > 0) {
        list.push({ key: 'rest', text: `余${outcome.value.remainder}`, tone: 'operator' })
      }
    }
  }
  return list
})

// Shrink the text as the equation grows; CJK glyphs count double.
const fontSize = computed(() => {
  const units = tokens.value.reduce(
    (sum, { text }) => sum + 0.45 + [...text].reduce((n, char) => n + (char === '余' ? 1.6 : 1), 0),
    0,
  )
  return `min(68cqh, ${Math.min(30, 138 / Math.max(units, 1)).toFixed(2)}cqw)`
})
</script>

<template>
  <div id="mouth" class="mouth" :class="mood">
    <div class="teeth" aria-hidden="true"><i /><i /></div>
    <output class="equation" :style="{ fontSize }" aria-live="polite">
      <span v-for="token in tokens" :key="token.key + token.text" class="token" :class="token.tone">{{
        token.text
      }}</span>
      <span v-if="mode === 'music' && !tokens.length" class="token slot">♪</span>
    </output>
    <div class="tongue" aria-hidden="true" />
  </div>
</template>

<style scoped>
.mouth {
  position: relative;
  height: 100%;
  container-type: size;
  border-radius: 2.2rem 2.2rem 4rem 4rem;
  background: var(--color-plum);
  overflow: hidden;
  display: grid;
  place-items: center;
}
.teeth {
  position: absolute;
  inset: 0 12% auto;
  display: flex;
  justify-content: space-between;
}
.teeth i {
  width: 9cqw;
  height: 13cqh;
  background: #fff;
  border-radius: 0 0 50% 50%;
}
.tongue {
  position: absolute;
  bottom: -14cqh;
  width: 46%;
  height: 26cqh;
  border-radius: 50%;
  background: #ff5d7a;
}
.equation {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: baseline;
  gap: 0.22em;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.token {
  animation: pop 0.28s cubic-bezier(0.3, 1.8, 0.5, 1);
}
.number {
  color: #fff;
}
.operator {
  color: #ffa98a;
}
.result {
  color: var(--color-sun);
}
.slot {
  color: var(--color-sun);
  animation: wait 1.1s ease-in-out infinite;
}
.chew {
  animation: chew 0.17s ease-in-out 4 alternate;
}
.oops {
  animation: shake 0.45s;
}
@keyframes pop {
  from {
    transform: scale(0.3);
  }
}
@keyframes wait {
  50% {
    transform: translateY(-8%) rotate(8deg);
  }
}
@keyframes chew {
  to {
    transform: scale(1.03, 0.55);
  }
}
@keyframes shake {
  25% {
    transform: translateX(-3%);
  }
  50% {
    transform: translateX(3%);
  }
  75% {
    transform: translateX(-2%);
  }
}
</style>
