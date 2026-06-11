import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import i18n from './locales/i18n'
import './styles/global.css'
import { setupAlertSound } from './utils/alertSound'

setupAlertSound()

createApp(App).use(createPinia()).use(router).use(i18n).mount('#app')
