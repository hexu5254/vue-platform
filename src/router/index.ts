import { createRouter, createWebHistory } from 'vue-router'
import { useAdminStore } from '@/stores/admin'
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
      component: () => import('@/layouts/MainLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'Home',
          component: () => import('@/views/HomeDashboardView.vue'),
        },
        {
          path: 'home',
          redirect: { name: 'Home' },
        },
        /** 菜单试页：路径填 /play 或 /play/片段；片段为纯数字时按菜单 id 拉操作码 */
        {
          path: 'play',
          name: 'MenuPlayground',
          component: () => import('@/views/MenuPlaygroundView.vue'),
        },
        {
          path: 'play/:pathMatch(.*)*',
          name: 'MenuPlaygroundTail',
          component: () => import('@/views/MenuPlaygroundView.vue'),
        },
        {
          path: 'admin/users',
          name: 'AdminUsers',
          component: () => import('@/views/AdminUsersListView.vue'),
          meta: { requiresAdmin: true },
        },
        {
          path: 'admin/users/new',
          name: 'AdminUsersNew',
          component: () => import('@/views/AdminUsersCreateView.vue'),
          meta: { requiresAdmin: true },
        },
        {
          path: 'admin/users/:id/edit',
          name: 'AdminUsersEdit',
          component: () => import('@/views/AdminUsersEditView.vue'),
          meta: { requiresAdmin: true },
          props: true,
        },
        {
          path: 'admin/menus',
          name: 'AdminMenus',
          component: () => import('@/views/AdminMenusView.vue'),
          meta: { requiresAdmin: true },
        },
        {
          path: 'admin/roles',
          name: 'AdminRoles',
          component: () => import('@/views/AdminRolesListView.vue'),
          meta: { requiresAdmin: true },
        },
        {
          path: 'admin/roles/new',
          name: 'AdminRolesNew',
          component: () => import('@/views/AdminRoleCreateView.vue'),
          meta: { requiresAdmin: true },
        },
        {
          path: 'admin/roles/:id/edit',
          name: 'AdminRolesEdit',
          component: () => import('@/views/AdminRoleEditView.vue'),
          meta: { requiresAdmin: true },
          props: true,
        },
        {
          path: 'admin/roles/:id/menu-permissions',
          name: 'AdminRoleMenuPermissions',
          component: () => import('@/views/AdminRoleMenuPermissionsView.vue'),
          meta: { requiresAdmin: true },
          props: true,
        },
      ],
    },
    {
      path: '/forbidden',
      name: 'Forbidden',
      component: () => import('@/views/ForbiddenView.vue'),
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

  if (to.meta.requiresAdmin) {
    const admin = useAdminStore()
    const ok = await admin.ensureProbed()
    if (!ok) return { name: 'Forbidden' }
  }

  return true
})

export default router
