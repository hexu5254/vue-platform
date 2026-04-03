import type { MenuVisibleNode } from '@/types/permissions'
import type { RouteLocationRaw } from 'vue-router'

/**
 * 将后端菜单 path / id 映射到前端路由（与 Flyway 种子、router 约定对齐）。
 */
export function menuToRoute(menu: MenuVisibleNode): RouteLocationRaw | null {
  const id = menu.id
  const p = (menu.path ?? '').trim()
  if (id === 10001 || p === '/workbench' || p === '/') {
    return { name: 'Home' }
  }
  if (p.startsWith('/')) {
    return { path: p }
  }
  return null
}
