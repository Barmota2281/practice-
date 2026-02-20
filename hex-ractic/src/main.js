import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import './firebase/initCounters.js' // Инициализация счетчиков для уникальных ID

createApp(App).mount('#app')
