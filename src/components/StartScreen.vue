<script setup lang="ts">
const emit = defineEmits<{ start: [] }>()
</script>

<template>
  <button type="button" class="start" @click="emit('start')">
    <svg viewBox="0 0 400 330" aria-hidden="true">
      <path d="M96 110 Q66 60 78 10 Q130 34 156 100Z M304 110 Q334 60 322 10 Q270 34 244 100Z" fill="#ffd23f" />
      <path d="M40 330 V210 C40 120 110 78 200 78 S360 120 360 210 V330Z" fill="#ff6b3d" />
      <path d="M112 178 Q142 202 172 178 M228 178 Q258 202 288 178" fill="none" stroke="#3b1230" stroke-width="11" stroke-linecap="round" />
      <ellipse class="snore" cx="200" cy="250" rx="34" ry="26" fill="#3b1230" />
    </svg>
    <strong>嘘，小怪兽睡着了</strong>
    <span>点一下，叫醒它</span>
  </button>
</template>

<style scoped>
.start {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.2rem;
  background: var(--color-mint);
}
svg {
  width: min(56vmin, 26rem);
  transform-origin: bottom;
  animation: sleep 2.6s ease-in-out infinite;
}
.snore {
  transform-box: fill-box;
  transform-origin: center;
  animation: snore 2.6s ease-in-out infinite;
}
strong {
  font-size: clamp(1.7rem, 5vmin, 2.8rem);
  font-weight: 800;
}
span {
  padding: 0.8rem 2rem;
  border-radius: 999px;
  background: var(--color-sun);
  box-shadow: 0 6px 0 #d29f0c;
  font-size: clamp(1.2rem, 3.4vmin, 1.8rem);
  font-weight: 800;
}
@keyframes sleep {
  50% {
    transform: scaleY(1.05);
  }
}
@keyframes snore {
  50% {
    transform: scale(0.45);
  }
}
</style>
