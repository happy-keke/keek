<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ burst: number }>()
const COLORS = ['#e23b3b', '#ffd23f', '#2374d6', '#9743c4', '#4f9a2e', '#fff'] as const

const pieces = computed(() =>
  Array.from({ length: props.burst > 0 ? 36 : 0 }, (_, index) => {
    const angle = Math.random() * Math.PI * 2
    const reach = 18 + Math.random() * 34
    return {
      id: `${props.burst}-${index}`,
      style: {
        '--x': `${Math.cos(angle) * reach}vmax`,
        '--y': `${Math.sin(angle) * reach - 12}vmax`,
        '--r': `${Math.random() * 900 - 450}deg`,
        background: COLORS[index % COLORS.length],
        borderRadius: index % 3 === 0 ? '50%' : '4px',
      },
    }
  }),
)
</script>

<template>
  <div class="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
    <i v-for="piece in pieces" :key="piece.id" class="piece" :style="piece.style" />
  </div>
</template>

<style scoped>
.piece {
  position: absolute;
  left: 50%;
  top: 45%;
  width: 18px;
  height: 18px;
  opacity: 0;
  animation: burst 1.3s cubic-bezier(0.1, 0.8, 0.4, 1);
}
@keyframes burst {
  from {
    opacity: 1;
    transform: scale(0.3);
  }
  60% {
    opacity: 1;
  }
  to {
    opacity: 0;
    transform: translate(var(--x), calc(var(--y) + 26vmax)) rotate(var(--r));
  }
}
@media (prefers-reduced-motion: reduce) {
  .piece {
    display: none;
  }
}
</style>
