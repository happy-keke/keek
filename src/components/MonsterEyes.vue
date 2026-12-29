<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import type { Mood } from '../stores/game'

const props = defineProps<{ mood: Mood }>()

const root = useTemplateRef<HTMLDivElement>('root')
const look = ref({ x: 0, y: 0 })
const closed = computed(() => props.mood === 'happy' || props.mood === 'giggle')
const pupilStyle = computed(() => ({
  transform: `translate(${look.value.x * 42}%, ${look.value.y * 42}%)`,
}))

function follow(event: PointerEvent): void {
  const box = root.value?.getBoundingClientRect()
  if (!box) return
  const dx = event.clientX - (box.left + box.width / 2)
  const dy = event.clientY - (box.top + box.height / 2)
  const distance = Math.hypot(dx, dy) || 1
  const reach = Math.min(1, distance / 160)
  look.value = { x: (dx / distance) * reach, y: (dy / distance) * reach }
}

onMounted(() => {
  window.addEventListener('pointerdown', follow, { passive: true })
  window.addEventListener('pointermove', follow, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', follow)
  window.removeEventListener('pointermove', follow)
})
</script>

<template>
  <div ref="root" class="eyes" :class="{ closed, worried: mood === 'oops' }" aria-hidden="true">
    <div v-for="side in ['left', 'right']" :key="side" class="eye" :class="side">
      <div class="pupil" :style="pupilStyle"><i /></div>
      <svg class="smile" viewBox="0 0 100 100">
        <path d="M12 64 Q50 14 88 64" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.eyes {
  display: flex;
  justify-content: center;
  gap: 6%;
  height: 100%;
}
.eye {
  position: relative;
  height: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #fff;
  display: grid;
  place-items: center;
  overflow: hidden;
  animation: blink 4.6s infinite;
}
.pupil {
  width: 50%;
  height: 50%;
  border-radius: 50%;
  background: var(--color-plum);
  transition: transform 0.12s ease-out;
}
.pupil i {
  display: block;
  width: 34%;
  height: 34%;
  margin: 14% 0 0 52%;
  border-radius: 50%;
  background: #fff;
}
.smile {
  display: none;
  position: absolute;
  inset: 0;
}
.smile path {
  fill: none;
  stroke: var(--color-plum);
  stroke-width: 15;
  stroke-linecap: round;
}
.closed .eye {
  background: transparent;
  animation: none;
}
.closed .pupil {
  display: none;
}
.closed .smile {
  display: block;
}
/* Worried: slanted eyelids in fur colour. */
.worried .eye::after {
  content: '';
  position: absolute;
  inset: -45% -20% 62%;
  background: var(--color-fur-deep);
}
.worried .left::after {
  transform: rotate(-18deg);
}
.worried .right::after {
  transform: rotate(18deg);
}
@keyframes blink {
  0%,
  94%,
  100% {
    transform: scaleY(1);
  }
  97% {
    transform: scaleY(0.08);
  }
}
</style>
