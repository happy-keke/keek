<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import ConfettiBurst from './components/ConfettiBurst.vue'
import KeyPad from './components/KeyPad.vue'
import MonsterBody from './components/MonsterBody.vue'
import StartScreen from './components/StartScreen.vue'
import TopBar from './components/TopBar.vue'
import { useSound } from './composables/useSound'
import { useGameStore } from './stores/game'

const game = useGameStore()
const { party } = storeToRefs(game)
const sound = useSound()
const awake = ref(false)

function wakeUp(): void {
  sound.unlock()
  awake.value = true
  game.tickle()
  sound.speak('你好呀！我肚子饿了，喂我吃数字吧！')
}
</script>

<template>
  <StartScreen v-if="!awake" @start="wakeUp" />
  <main v-else class="layout">
    <TopBar class="top" />
    <MonsterBody class="body" />
    <KeyPad class="keys" />
    <ConfettiBurst :burst="party" />
  </main>
</template>

<style scoped>
.layout {
  height: 100%;
  display: grid;
  gap: 0.8rem 1.6rem;
  padding: max(0.8rem, env(safe-area-inset-top)) max(1.2rem, env(safe-area-inset-right)) 0
    max(1.2rem, env(safe-area-inset-left));
  grid-template: auto minmax(0, 1fr) / minmax(0, 1.12fr) minmax(0, 1fr);
  grid-template-areas: 'top top' 'body keys';
}
.top {
  grid-area: top;
}
.body {
  grid-area: body;
}
.keys {
  grid-area: keys;
  height: auto;
  margin-bottom: max(1rem, env(safe-area-inset-bottom));
}
@media (orientation: portrait) {
  .layout {
    grid-template: auto minmax(0, 1fr) minmax(0, 1fr) / minmax(0, 1fr);
    grid-template-areas: 'top' 'body' 'keys';
    row-gap: 0;
  }
  .keys {
    margin-top: 1rem;
  }
}
</style>
