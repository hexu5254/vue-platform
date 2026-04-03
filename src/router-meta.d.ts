import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean
    requiresAuth?: boolean
    /** P0 §6.4：页级菜单 id，用于拉取 op-codes */
    menuId?: number
    /** §8.1：需平台管理员；守卫内探测 GET /api/admin/users?page=0&size=1 */
    requiresAdmin?: boolean
  }
}

export {}
