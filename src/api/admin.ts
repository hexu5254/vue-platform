/**
 * 平台管理员用户 CRUD、角色绑定、密码重置与管理员探测（/api/admin/users）。
 */
import { fetchApi, fetchApiNoContent, unwrapSuccessData } from '@/api/client'
import { ApiException } from '@/types/auth'
import type {
  AdminUserPage,
  AdminUserRow,
  CreateAdminUserRequest,
  UpdateAdminUserRequest,
} from '@/types/admin'

export type ListUsersQuery = {
  page: number
  size: number
  /** 如 `code,asc`；白名单：code、name、id、createTime、modifyTime、status */
  sort?: string
  /** 不传：默认不含已删除；查已删传 `0`（与 SmUserSpecifications 一致） */
  status?: string | number
  /** 对登录名、姓名模糊匹配（后端 ILIKE） */
  keyword?: string
}

export const adminApi = {
  listUsers: (q: ListUsersQuery) => apiListUsers(q),
  getUser: (id: number) => apiGetUser(id),
  createUser: (body: CreateAdminUserRequest) => apiCreateUser(body),
  updateUser: (id: number, body: UpdateAdminUserRequest) => apiUpdateUser(id, body),
  putUserRoles: (id: number, roleIds: number[]) => apiPutUserRoles(id, roleIds),
  deleteUser: (id: number) => apiDeleteUser(id),
  resetPassword: (id: number, newPassword: string) => apiResetUserPassword(id, newPassword),
}

/** 拼装 Spring Data 风格分页与筛选 query（page 从 0 开始） */
function buildUsersQuery(q: ListUsersQuery): string {
  const p = new URLSearchParams()
  p.set('page', String(q.page))
  p.set('size', String(q.size))
  if (q.sort != null && q.sort !== '') p.set('sort', q.sort)
  if (q.status !== undefined && q.status !== '') p.set('status', String(q.status))
  if (q.keyword != null && q.keyword.trim() !== '') p.set('keyword', q.keyword.trim())
  return p.toString()
}

/** GET /api/admin/users?page=&size=&sort=&status= */
export async function apiListUsers(q: ListUsersQuery): Promise<AdminUserPage> {
  const json = await fetchApi(`/api/admin/users?${buildUsersQuery(q)}`, { method: 'GET' })
  return unwrapSuccessData<AdminUserPage>(json)
}

/** GET /api/admin/users/{id} */
export async function apiGetUser(id: number): Promise<AdminUserRow> {
  const json = await fetchApi(`/api/admin/users/${id}`, { method: 'GET' })
  return unwrapSuccessData<AdminUserRow>(json)
}

/** POST /api/admin/users → 201 或 200 + data */
export async function apiCreateUser(body: CreateAdminUserRequest): Promise<AdminUserRow> {
  const json = await fetchApi('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<AdminUserRow>(json)
}

/** PATCH /api/admin/users/{id} */
export async function apiUpdateUser(id: number, body: UpdateAdminUserRequest): Promise<AdminUserRow> {
  const json = await fetchApi(`/api/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<AdminUserRow>(json)
}

/** PUT /api/admin/users/{id}/roles；roleIds 可为 [] 清空 */
export async function apiPutUserRoles(id: number, roleIds: number[]): Promise<number[]> {
  const json = await fetchApi(`/api/admin/users/${id}/roles`, {
    method: 'PUT',
    body: JSON.stringify({ roleIds }),
  })
  const data = unwrapSuccessData<{ roleIds: number[] }>(json)
  return data.roleIds
}

/** DELETE /api/admin/users/{id} → 204 逻辑删除 */
export async function apiDeleteUser(id: number): Promise<void> {
  await fetchApiNoContent(`/api/admin/users/${id}`, { method: 'DELETE' })
}

/** POST /api/admin/users/{id}/reset-password → 204，body：newPassword */
export async function apiResetUserPassword(id: number, newPassword: string): Promise<void> {
  await fetchApiNoContent(`/api/admin/users/${id}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword, forceChangeOnNextLogin: false }),
  })
}

/** 轻量探测平台管理员：200 视为有权限，403 视为无（会产生列表审计日志，介意可换专用 capabilities 接口） */
export async function probeAdminAccess(): Promise<boolean> {
  try {
    await apiListUsers({ page: 0, size: 1 })
    return true
  } catch (e) {
    if (e instanceof ApiException && e.status === 403) return false
    throw e
  }
}
