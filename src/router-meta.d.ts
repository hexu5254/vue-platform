/** 扩展 vue-router 的 meta，供守卫与页面消费 */
import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** 登录/注册等：true 时不走 /me，可直接进入 */
    public?: boolean
    /** 需已登录（本项目中 MainLayout 子路由统一为 true） */
    requiresAuth?: boolean
    /** P0 §6.4：页级菜单 id，用于拉取 op-codes */
    menuId?: number
    /** §8.1：需平台管理员；守卫内探测 GET /api/admin/users?page=0&size=1 */
    requiresAdmin?: boolean
  }
}

export {}
