<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useFlyToMouth } from '../composables/useFlyToMouth'
import type { Operator } from '../lib/math'
import type { Level } from '../lib/quiz'
import { SONGS } from '../lib/songs'
import { useGameStore } from '../stores/game'

interface Key {
  id: string
  label: string
  kind: 'digit' | 'side' | 'tool' | 'equals'
  area: string
  name?: string
  active?: boolean
  flies?: boolean
  press: () => void
}

const game = useGameStore()
const { mode, level, song, nextNote, operator, outcome } = storeToRefs(game)
const { fly } = useFlyToMouth()

const SIDE_AREAS = ['s1', 's2', 's3', 's4'] as const
const OPERATORS: readonly { op: Operator; label: string; name: string }[] = [
  { op: '÷', label: '÷', name: '除以' },
  { op: '×', label: '×', name: '乘' },
  { op: '-', label: '−', name: '减' },
  { op: '+', label: '+', name: '加' },
]
const LEVELS: readonly { id: Level; label: string }[] = [
  { id: 'ten', label: '10以内' },
  { id: 'twenty', label: '20以内' },
  { id: 'times', label: '乘除法' },
]

const digitKeys: Key[] = Array.from({ length: 10 }, (_, digit) => ({
  id: `d${digit}`,
  label: `${digit}`,
  kind: 'digit',
  area: `d${digit}`,
  flies: true,
  press: () => game.pressDigit(digit),
}))

// The four side keys change with the mode: operators, quiz levels or songs.
const sideKeys = computed<Key[]>(() => {
  if (mode.value === 'calc') {
    return OPERATORS.map(({ op, label, name }, index) => ({
      id: `op${op}`,
      label,
      name,
      kind: 'side',
      area: SIDE_AREAS[index],
      active: operator.value === op && !outcome.value,
      flies: true,
      press: () => game.pressOperator(op),
    }))
  }
  if (mode.value === 'quiz') {
    return [
      ...LEVELS.map<Key>(({ id, label }, index) => ({
        id,
        label,
        kind: 'side',
        area: SIDE_AREAS[index],
        active: level.value === id,
        press: () => game.setLevel(id),
      })),
      { id: 'skip', label: '换一题', kind: 'side', area: 's4', press: () => game.newQuestion() },
    ]
  }
  return [
    ...SONGS.map<Key>((item, index) => ({
      id: item.id,
      label: item.title,
      kind: 'side',
      area: SIDE_AREAS[index],
      active: song.value?.id === item.id,
      press: () => game.setSong(item),
    })),
    {
      id: 'free',
      label: '自由弹',
      kind: 'side',
      area: 's4',
      active: song.value === null,
      press: () => game.setSong(null),
    },
  ]
})

const keys = computed<Key[]>(() => [
  { id: 'clear', label: mode.value === 'music' ? '重来' : '清空', kind: 'tool', area: 'c', press: game.pressClear },
  { id: 'erase', label: '⌫', name: '删掉一个', kind: 'tool', area: 'x', press: game.pressErase },
  ...sideKeys.value,
  ...digitKeys,
  {
    id: 'equals',
    label: mode.value === 'music' ? '咚' : '=',
    name: mode.value === 'music' ? '咚' : '等于',
    kind: 'equals',
    area: 'e',
    press: game.pressEquals,
  },
])

function trigger(key: Key, target: EventTarget | null): void {
  key.press()
  if (key.flies && target instanceof HTMLElement) fly(target, key.label)
}

function onPointerDown(key: Key, event: PointerEvent): void {
  if (event.button === 0) trigger(key, event.currentTarget)
}

// Pointer taps are handled on pointerdown for speed; detail 0 means keyboard or VoiceOver.
function onClick(key: Key, event: MouseEvent): void {
  if (event.detail === 0) trigger(key, event.currentTarget)
}

const SHORTCUTS: Record<string, string> = {
  '+': 'op+', '-': 'op-', '*': 'op×', '/': 'op÷', '=': 'equals', Enter: 'equals',
  Backspace: 'erase', Escape: 'clear',
}

function onKeydown(event: KeyboardEvent): void {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
  // Let Enter activate whichever button currently has focus.
  if (event.key === 'Enter' && document.activeElement instanceof HTMLButtonElement) return
  const id = /^\d$/.test(event.key) ? `d${event.key}` : SHORTCUTS[event.key]
  const key = keys.value.find((item) => item.id === id)
  if (!key) return
  event.preventDefault()
  trigger(key, document.querySelector(`[data-key="${key.id}"]`))
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="pad" role="group" aria-label="按键">
    <button
      v-for="key in keys"
      :key="key.id"
      type="button"
      class="key"
      :class="[
        key.kind,
        key.kind === 'digit' ? key.id : '',
        { active: key.active, word: key.label.length > 1, glow: nextNote !== null && key.id === `d${nextNote}` },
      ]"
      :style="{ gridArea: key.area }"
      :data-key="key.id"
      :aria-label="key.name ?? key.label"
      :aria-pressed="key.active"
      @pointerdown="onPointerDown(key, $event)"
      @click="onClick(key, $event)"
    >
      {{ key.label }}
    </button>
  </div>
</template>

<style scoped>
.pad {
  height: 100%;
  min-height: 0;
  container-type: size;
  display: grid;
  gap: clamp(0.5rem, 1.5vmin, 0.9rem);
  grid-template: repeat(5, minmax(0, 1fr)) / repeat(4, minmax(0, 1fr));
  grid-template-areas:
    'c x s1 s2'
    'd7 d8 d9 s3'
    'd4 d5 d6 s4'
    'd1 d2 d3 e'
    'd0 d0 d0 e';
}
.key {
  --face: #fff;
  --edge: #c9d8d3;
  --ink: var(--color-plum);
  min-width: 0;
  border-radius: 1.6rem;
  background: var(--face);
  color: var(--ink);
  box-shadow: 0 7px 0 var(--edge);
  font-size: min(11cqh, 14cqw);
  font-weight: 800;
  line-height: 1;
  margin-bottom: 7px;
  transition: transform 0.07s, box-shadow 0.07s;
}
.key:active {
  transform: translateY(6px);
  box-shadow: 0 1px 0 var(--edge);
}
.word {
  font-size: min(5cqh, 4.8cqw);
}
.digit {
  --ink: #fff;
}
/* Toy-xylophone colours: every digit always owns one colour and one note. */
.d1 { --face: #e23b3b; --edge: #a82323; }
.d2 { --face: #e8701a; --edge: #ab4d0b; }
.d3 { --face: #c98a00; --edge: #8f6200; }
.d4 { --face: #4f9a2e; --edge: #36701d; }
.d5 { --face: #12917d; --edge: #0a6657; }
.d6 { --face: #2374d6; --edge: #15509a; }
.d7 { --face: #5a55d2; --edge: #3b379b; }
.d8 { --face: #9743c4; --edge: #6c2a90; }
.d9 { --face: #d63384; --edge: #9a1f5c; }
.d0 { --face: #8a5a44; --edge: #5f3b2b; }
.side {
  --face: var(--color-sun);
  --edge: #d29f0c;
}
.side.active {
  --face: var(--color-plum);
  --edge: #1f0718;
  --ink: var(--color-sun);
}
.equals {
  --face: var(--color-fur);
  --edge: var(--color-fur-deep);
  font-size: min(16cqh, 18cqw);
}
.glow {
  outline: 6px solid #fff;
  animation: glow 0.7s ease-in-out infinite alternate;
}
@keyframes glow {
  to {
    transform: scale(1.05);
    outline-width: 10px;
  }
}
</style>
