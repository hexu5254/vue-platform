/**
 * 权限接口返回结构：单菜单操作码、可见菜单树节点。
 */
/** GET /api/permissions/menus/{menuId}/op-codes 的 data 形态（menuId 序列化可能为 string） */
export interface MenuOpCodesDto {
  menuId: number | string
  opCodes: string[]
}

/** GET /api/permissions/menus/visible 的树节点（与后端 MenuVisibleNodeDto 字段一致） */
export interface MenuVisibleNode {
  id: number
  parentId: number | null
  name: string
  path: string | null
  icon: string | null
  menuType: string
  sequ: number
  children?: MenuVisibleNode[]
}
