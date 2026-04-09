/**
 * 与后端 AdminMenuOpOptionDto 一致。
 * 来源：/api/admin/menu-ops/select-options；用于角色菜单权限页勾选。
 */
export interface AdminMenuOpOption {
  id: number
  code: string
  name: string
  menuId: number
  menuName: string
}
