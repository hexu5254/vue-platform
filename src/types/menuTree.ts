/**
 * 管理端菜单树、分配树、操作定义等类型（/api/admin/menus/*）。
 */
/** 与后端 AdminMenuTreeRowDto 一致 */
export interface AdminMenuTreeRow {
  id: number
  parentId: number | null
  name: string
  sequ: number
}

/** GET assign-tree 单条操作（AdminAssignTreeOpDto） */
export interface AdminAssignTreeOp {
  id: number
  code: string
  name: string
}

/** GET assign-tree 节点（AdminMenuAssignNodeDto） */
export interface AdminMenuAssignNode {
  id: number
  parentId: number | null
  name: string
  sequ: number
  operations: AdminAssignTreeOp[]
  children: AdminMenuAssignNode[]
}

/** 与后端 AdminMenuRowDto 一致 */
export interface AdminMenuRow {
  id: number
  parentId: number | null
  name: string
  path: string | null
  icon: string | null
  menuType: string
  clientType: string
  sequ: number
  status: string
  controlType: string | null
}

export interface AdminCreateMenuBody {
  name: string
  parentId?: number | null
  path?: string
  icon?: string
  menuType?: string
  clientType?: string
  sequ?: number
  controlType?: string
}

export interface AdminPatchMenuBody {
  name?: string
  path?: string | null
  icon?: string | null
  menuType?: string
  sequ?: number
  status?: string
  controlType?: string | null
  parentId?: number | null
  clearParent?: boolean
}

/** GET .../menus/{id}/op-definitions */
export interface AdminMenuOpDef {
  id: number
  code: string
  name: string
  sequ: number
  status: string
}

/** PUT .../menus/{id}/op-definitions 单项 */
export interface AdminMenuOpUpsertItem {
  id?: number
  code: string
  name?: string
  sequ: number
}
