<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { SOUND_PACKS, useSound, type SoundPack } from '../composables/useSound'
import { useGameStore, type Mode } from '../stores/game'

const game = useGameStore()
const { mode, stars } = storeToRefs(game)
const sound = useSound()

const MODES: readonly { id: Mode; label: string }[] = [
  { id: 'calc', label: '算一算' },
  { id: 'quiz', label: '考考我' },
  { id: 'music', label: '弹一弹' },
]
const PACK_ORDER = Object.keys(SOUND_PACKS) as SoundPack[]

function nextPack(): void {
  const index = PACK_ORDER.indexOf(sound.pack.value)
  sound.setPack(PACK_ORDER[(index + 1) % PACK_ORDER.length])
  sound.digit(1)
  window.setTimeout(() => sound.digit(3), 160)
  window.setTimeout(() => sound.digit(5), 320)
}
</script>

<template>
  <header class="flex flex-wrap items-center justify-between gap-2 text-base font-bold sm:text-xl">
    <nav class="flex rounded-full bg-mint-deep p-1" aria-label="玩法">
      <button
        v-for="item in MODES"
        :key="item.id"
        type="button"
        class="min-h-11 rounded-full px-3 whitespace-nowrap sm:px-5"
        :class="mode === item.id ? 'bg-white' : ''"
        :aria-pressed="mode === item.id"
        @click="game.setMode(item.id)"
      >
        {{ item.label }}
      </button>
    </nav>
    <div class="flex items-center gap-2">
      <span class="flex min-h-11 items-center gap-1 px-2 tabular-nums" :aria-label="`${stars} 颗星星`">
        <svg class="size-7 fill-sun stroke-plum" viewBox="0 0 24 24" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
        </svg>
        {{ stars }}
      </span>
      <button type="button" class="min-h-11 rounded-full bg-white px-4 whitespace-nowrap" aria-label="换声音" @click="nextPack">
        ♪ {{ SOUND_PACKS[sound.pack.value] }}
      </button>
      <button
        type="button"
        class="min-h-11 rounded-full px-4 whitespace-nowrap"
        :class="sound.voiceOn.value ? 'bg-white' : 'bg-mint-deep line-through'"
        :aria-pressed="sound.voiceOn.value"
        @click="sound.toggleVoice()"
      >
        说话
      </button>
    </div>
  </header>
</template>
