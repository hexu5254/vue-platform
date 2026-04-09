/**
 * 角色与菜单操作授权相关 DTO（/api/admin/roles、详情 assignedOpIds、ReplaceRoleOpsRequest 等）。
 */
/** 与后端 AdminRoleOptionDto 一致（角色下拉选项） */
export interface AdminRoleOption {
  id: number
  code: string
  name: string
}

/** 与后端 AdminRoleRowDto 一致 */
export interface AdminRoleRow {
  id: number
  code: string
  name: string
  status: string
  isViewAll: string
  sequ: number
}

/** 与后端 AdminRoleDetailDto 一致 */
export interface AdminRoleDetail {
  id: number
  code: string
  name: string
  roleDesc: string | null
  status: string
  isInner: string
  isViewAll: string
  sequ: number
  assignedOpIds: number[]
}

export interface AdminRoleListPage {
  content: AdminRoleRow[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface CreateAdminRoleRequest {
  code: string
  name: string
  roleDesc?: string | null
}

export interface PatchAdminRoleRequest {
  name?: string | null
  roleDesc?: string | null
  status?: string | null
  isViewAll?: string | null
  sequ?: number | null
}

export interface ReplaceRoleOpsRequest {
  opIds: number[]
}
