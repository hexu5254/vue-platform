/**
 * 路由：公开页白名单、受保护区需 hydrate、管理路由需管理员探测。
 */
import { createRouter, createWebHistory } from 'vue-router'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import { safeInternalPath } from '@/utils/redirect'

/** 不调用 GET /me 的页面（避免登录/注册页无 Cookie 时多余请求） */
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
    // 业务壳：侧栏 + 子路由，整棵子树默认需登录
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
    // 独立全屏页：已登录但非管理员访问管理路由时被重定向至此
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

  // 1) 公开路由：已登录则离开登录/注册（防循环）；redirect 需防开放重定向
  if (publicNames.includes(String(to.name))) {
    if ((to.name === 'Login' || to.name === 'Register') && auth.user) {
      const raw = typeof to.query.redirect === 'string' ? to.query.redirect : ''
      const path = safeInternalPath(raw) ?? '/'
      return { path, replace: true }
    }
    return true
  }

  // 2) 受保护路由：合并为一次 /me，写入 user 与 hydrated
  await auth.hydrateFromMe()

  if (!auth.user) {
    return { name: 'Login', query: { redirect: to.fullPath } }
  }

  // 3) 管理后台：用列表接口探测是否平台管理员（403 → Forbidden）
  if (to.meta.requiresAdmin) {
    const admin = useAdminStore()
    const ok = await admin.ensureProbed()
    if (!ok) return { name: 'Forbidden' }
  }

  return true
})

export default router
