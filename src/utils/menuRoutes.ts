/** 将后端菜单 path 转成 vue-router 的 to（首页特判为 name: Home） */
import type { MenuVisibleNode } from '@/types/permissions'
import type { RouteLocationRaw } from 'vue-router'

/**
 * 将后端菜单 path 映射到前端路由。
 * 侧栏「首页」由 MainLayout 固定指向 { name: 'Home' }（path /），不经此函数。
 */
export function menuToRoute(menu: MenuVisibleNode): RouteLocationRaw | null {
  const p = (menu.path ?? '').trim()
  if (p === '/') {
    return { name: 'Home' }
  }
  if (p.startsWith('/')) {
    return { path: p }
  }
  return null
}
