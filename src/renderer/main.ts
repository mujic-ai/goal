import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { createAtlasRouter } from './router'
import './styles/tokens.css'

createApp(App).use(createPinia()).use(createAtlasRouter()).mount('#app')
