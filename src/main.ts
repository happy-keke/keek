import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

createApp(App).use(createPinia()).mount('#app')

// iPadOS ignores user-scalable=no, so block pinch zoom and long-press menus here.
document.addEventListener('gesturestart', (event) => event.preventDefault())
document.addEventListener('contextmenu', (event) => event.preventDefault())

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error: unknown) => {
    console.warn('Offline mode unavailable', error)
  })
}
