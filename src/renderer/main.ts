import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { createAtlasRouter } from './router'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/app.css'
import './styles/screens/index.css'
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css'

createApp(App).use(createPinia()).use(createAtlasRouter()).mount('#app')
