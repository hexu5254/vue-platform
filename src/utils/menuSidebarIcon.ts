/** 与后端 AdminMenuService 新建菜单默认 icon 一致 */
export const DEFAULT_SIDEBAR_MENU_ICON = 'sidebar-default'

export type MenuSidebarIconKind = 'default' | 'img'

export function menuSidebarIconKind(icon: string | null | undefined): MenuSidebarIconKind {
  const t = (icon ?? '').trim()
  if (!t || t === DEFAULT_SIDEBAR_MENU_ICON) return 'default'
  if (/^https?:\/\//i.test(t) || t.startsWith('data:')) return 'img'
  return 'default'
}
