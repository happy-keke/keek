<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useFitSize } from '../composables/useFitSize'
import { useSound } from '../composables/useSound'
import { placeValues, type CandyKind } from '../lib/math'
import { useGameStore } from '../stores/game'

const game = useGameStore()
const { candies, mode, left, outcome, chewing, failed, message, song, songStep } = storeToRefs(game)
const sound = useSound()

/** Order in which each candy was tapped, keyed by "group-index". */
const counted = ref<Record<string, number>>({})
const signature = computed(() => JSON.stringify(candies.value))
watch(signature, () => (counted.value = {}))

/** Smaller candies (px) are too hard for little fingers, so they are only for looking at. */
const MIN_TAP_SIZE = 30

const candySize = useFitSize(useTemplateRef<HTMLDivElement>('groups'), signature, { property: '--candy', max: 58, min: 7 })

function canCount(kind: CandyKind): boolean {
  return kind !== 'eaten' && candySize.value >= MIN_TAP_SIZE
}

const countable = computed(() => candies.value?.some((group) => group.candies.some(canCount)) ?? false)

const places = computed(() => {
  if (mode.value !== 'calc' || candies.value || failed.value || left.value === '') return []
  return placeValues(outcome.value && !chewing.value ? outcome.value.value : Number(left.value))
})

const hint = computed(() => {
  if (message.value) return message.value
  if (mode.value === 'music') return song.value ? `跟着发光的键弹《${song.value.title}》` : '想弹什么就弹什么'
  if (mode.value === 'calc' && left.value === '') return '喂我吃数字吧！'
  return countable.value ? '点点糖果，一起数' : ''
})

function count(key: string): void {
  if (counted.value[key]) return
  const step = Object.keys(counted.value).length + 1
  counted.value = { ...counted.value, [key]: step }
  sound.count(step)
  sound.speak(`${step}`)
}
</script>

<template>
  <div class="belly">
    <p class="hint">{{ hint }}</p>

    <div v-if="mode === 'music'" class="track" aria-hidden="true">
      <template v-if="song">
        <i v-for="(_, index) in song.notes" :key="index" :class="{ done: index < songStep }" />
      </template>
    </div>

    <div v-else-if="places.length" class="places">
      <div v-for="place in places" :key="place.label" class="place">
        <b>{{ place.digit }}</b><span>{{ place.label }}</span>
      </div>
    </div>

    <div v-else-if="candies" ref="groups" class="groups">
      <div v-for="(group, g) in candies" :key="g" class="group" :class="{ plate: group.plate }">
        <button
          v-for="(kind, c) in group.candies"
          :key="c"
          type="button"
          class="candy"
          :class="[kind, { counted: counted[`${g}-${c}`] }]"
          :disabled="!canCount(kind)"
          :aria-label="kind === 'eaten' ? '被吃掉的糖果' : `糖果 ${c + 1}`"
          @click="count(`${g}-${c}`)"
        >
          {{ counted[`${g}-${c}`] ?? '' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.belly {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 0.8rem 1.2rem 1rem;
  background: var(--color-belly);
  border-radius: 3rem 3rem 0 0;
}
.hint {
  min-height: 1.6em;
  font-size: clamp(1rem, 2.1vmin, 1.35rem);
  font-weight: 700;
  text-align: center;
}
.groups {
  --candy: 58px;
  align-self: stretch;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-wrap: wrap;
  align-content: safe center;
  justify-content: center;
  gap: calc(var(--candy) * 0.3);
}
.group {
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: calc(var(--candy) * 0.14);
  max-width: calc(var(--candy) * 11.4);
}
.plate {
  min-width: calc(var(--candy) * 1.3);
  min-height: calc(var(--candy) * 1.3);
  padding: calc(var(--candy) * 0.15);
  border-radius: calc(var(--candy) * 0.7);
  background: #fff;
}
.candy {
  width: var(--candy);
  height: var(--candy);
  border-radius: 50%;
  font-size: calc(var(--candy) * 0.5);
  font-weight: 800;
  line-height: 1;
  color: #fff;
  background: radial-gradient(circle at 32% 28%, #fff 0 9%, transparent 10%), #e8336d;
  animation: drop 0.35s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.candy:disabled {
  cursor: default;
}
.candy.alt {
  background: radial-gradient(circle at 32% 28%, #fff 0 9%, transparent 10%), #2374d6;
}
.candy.eaten {
  color: var(--color-plum);
  background: transparent;
  border: 3px dashed #d9a273;
}
.candy.missing {
  color: var(--color-plum);
  background: transparent;
  border: 3px dashed #e8336d;
}
.candy.counted {
  transform: scale(1.12);
}
.places {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 0.3rem;
  max-width: 100%;
}
.place {
  display: grid;
  justify-items: center;
  flex: 0 1 2.9rem;
  min-width: 0;
  padding: 0.4rem 0.2rem;
  border-radius: 1rem;
  background: #fff;
}
.place b {
  font-size: clamp(1.2rem, 4vmin, 2rem);
  line-height: 1.1;
}
.place span {
  font-size: clamp(0.7rem, 1.9vmin, 1rem);
  font-weight: 700;
  white-space: nowrap;
}
.track {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: 0.45rem;
  max-width: 24rem;
}
.track i {
  width: 1.1rem;
  height: 1.1rem;
  border-radius: 50%;
  background: #fff;
}
.track i.done {
  background: #e8336d;
}
@keyframes drop {
  from {
    transform: translateY(-1.6rem) scale(0.4);
  }
}
</style>
