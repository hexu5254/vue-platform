import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { safeInternalPath } from '@/utils/redirect'

const publicNames = ['Login', 'Register']

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/register',
      name: 'Register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { public: true },
    },
    {
      path: '/',
      name: 'Home',
      component: () => import('@/views/HomeView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (publicNames.includes(String(to.name))) {
    if ((to.name === 'Login' || to.name === 'Register') && auth.user) {
      const raw = typeof to.query.redirect === 'string' ? to.query.redirect : ''
      const path = safeInternalPath(raw) ?? '/'
      return { path, replace: true }
    }
    return true
  }

  await auth.hydrateFromMe()

  if (!auth.user) {
    return { name: 'Login', query: { redirect: to.fullPath } }
  }
  return true
})

export default router
