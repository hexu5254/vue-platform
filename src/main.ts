import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@/styles/global.css'
import App from '@/App.vue'
import router from '@/router'
import { setUnauthorizedHandler } from '@/api/client'
import { useAuthStore } from '@/stores/auth'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

setUnauthorizedHandler(() => {
  const auth = useAuthStore()
  auth.onSessionExpired()
  const r = router.currentRoute.value
  if (publicRoute(r.name)) return
  void router.replace({
    name: 'Login',
    query: { redirect: r.fullPath },
  })
})

function publicRoute(name: symbol | string | null | undefined): boolean {
  return name === 'Login' || name === 'Register'
}

app.mount('#app')
