/**
 * 管理端用户 API 的 TypeScript 形状（与后端 DTO camelCase 对齐）。
 * AdminUserRow：AdminUserRowDto；AdminUserPage：Spring 分页包装。
 */
/** 与后端 AdminUserRowDto 一致（Jackson camelCase：code / name / userType …） */
export interface AdminUserRow {
  id: number
  code: string
  name: string | null
  status: string
  userType: string
  deptId: number | null
  deptName: string | null
  roleIds: number[]
  roleNames: string[]
  lastLoginTime: string | null
  lockedUntil: string | null
}

export interface AdminUserPage {
  content: AdminUserRow[]
  totalElements: number
  number: number
  size: number
}

/** 与后端 AdminCreateUserRequest 一致 */
export interface CreateAdminUserRequest {
  code: string
  password: string
  displayName?: string | null
  userType?: string | null
  /** 必填，一般为 "1" 正常 */
  status: string
  deptId?: number | null
  roleIds?: number[]
}

/** 与后端 AdminPatchUserRequest 一致（展示名用 name，非 displayName） */
export interface UpdateAdminUserRequest {
  name?: string | null
  status?: string | null
  userType?: number | null
  deptId?: number | null
  mobile?: string | null
}
