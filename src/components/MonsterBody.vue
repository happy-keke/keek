<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useGameStore } from '../stores/game'
import CandyBelly from './CandyBelly.vue'
import MonsterEyes from './MonsterEyes.vue'
import MonsterMouth from './MonsterMouth.vue'

const game = useGameStore()
const { mood } = storeToRefs(game)
</script>

<template>
  <section class="monster" :class="mood" aria-label="数字怪兽">
    <svg class="horns" viewBox="0 0 400 90" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path d="M84 90 Q50 50 62 4 Q112 24 142 90Z M316 90 Q350 50 338 4 Q288 24 258 90Z" />
    </svg>
    <div class="fur">
      <button type="button" class="face" aria-label="挠痒痒" @click="game.tickle()">
        <MonsterEyes :mood="mood" />
      </button>
      <div class="mouth-slot"><MonsterMouth /></div>
      <div class="belly-slot"><CandyBelly /></div>
    </div>
  </section>
</template>

<style scoped>
.monster {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  transform-origin: bottom;
  animation: breathe 3.4s ease-in-out infinite;
}
.horns {
  height: 9%;
  flex: none;
  margin-bottom: -6px;
}
.horns path {
  fill: var(--color-sun);
}
.fur {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-rows: 19% 34% minmax(0, 1fr);
  gap: 2.5%;
  padding-top: 3%;
  background: var(--color-fur);
  border-radius: 46% 46% 0 0 / 24% 24% 0 0;
}
.face {
  min-height: 0;
  width: 60%;
  margin-inline: auto;
}
.mouth-slot {
  min-height: 0;
  margin-inline: 6%;
}
.belly-slot {
  min-height: 0;
  margin-inline: 10%;
}
.happy {
  animation: bounce 0.45s ease-in-out 4;
}
.giggle {
  animation: wiggle 0.2s ease-in-out infinite;
}
@keyframes breathe {
  50% {
    transform: scaleY(1.012);
  }
}
@keyframes bounce {
  50% {
    transform: translateY(-2.5%) scaleY(1.03);
  }
}
@keyframes wiggle {
  25% {
    transform: rotate(-1.2deg);
  }
  75% {
    transform: rotate(1.2deg);
  }
}
@media (orientation: portrait) {
  .fur {
    border-radius: 40% 40% 0 0 / 30% 30% 0 0;
  }
}
</style>
