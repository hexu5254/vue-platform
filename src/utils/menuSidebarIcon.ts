/**
 * 侧栏图标：DEFAULT 与后端新建菜单默认 icon 一致；支持 http(s)/data URL 作图片。
 */
export const DEFAULT_SIDEBAR_MENU_ICON = 'sidebar-default'

export type MenuSidebarIconKind = 'default' | 'img'

export function menuSidebarIconKind(icon: string | null | undefined): MenuSidebarIconKind {
  const t = (icon ?? '').trim()
  if (!t || t === DEFAULT_SIDEBAR_MENU_ICON) return 'default'
  if (/^https?:\/\//i.test(t) || t.startsWith('data:')) return 'img'
  return 'default'
}
