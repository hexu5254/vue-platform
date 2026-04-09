/**
 * 应用入口：先挂载 Pinia/Router，再注册 401 全局处理，保证 handler 内可取 store。
 */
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

// 任意受保护 API 返回 401 + UNAUTHORIZED 时：清本地态并回登录（登录页不再跳转）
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
