/**
 * 角色列表/详情/创建/补丁/删除及菜单操作授权替换（/api/admin/roles*）。
 */
import { fetchApi, unwrapSuccessData } from '@/api/client'
import { ApiException } from '@/types/auth'
import type {
  AdminRoleDetail,
  AdminRoleListPage,
  AdminRoleOption,
  AdminRoleRow,
  CreateAdminRoleRequest,
  PatchAdminRoleRequest,
  ReplaceRoleOpsRequest,
} from '@/types/roles'

export type ListRolesQuery = {
  page: number
  size: number
  sort?: string
}

/** 角色分页查询字符串 */
function buildRolesQuery(q: ListRolesQuery): string {
  const p = new URLSearchParams()
  p.set('page', String(q.page))
  p.set('size', String(q.size))
  if (q.sort != null && q.sort !== '') p.set('sort', q.sort)
  return p.toString()
}

export const rolesApi = {
  list: (q: ListRolesQuery) => apiListRoles(q),
  listSelectOptions: () => apiListRoleSelectOptions(),
  getDetail: (id: number, clientType?: string) => apiGetRoleDetail(id, clientType),
  create: (body: CreateAdminRoleRequest) => apiCreateRole(body),
  patch: (id: number, body: PatchAdminRoleRequest) => apiPatchRole(id, body),
  delete: (id: number) => apiDeleteRole(id),
  replaceMenuPermissions: (id: number, clientType: string, body: ReplaceRoleOpsRequest) =>
    apiReplaceRoleMenuPermissions(id, clientType, body),
}

export async function apiListRoles(q: ListRolesQuery): Promise<AdminRoleListPage> {
  const json = await fetchApi(`/api/admin/roles?${buildRolesQuery(q)}`, { method: 'GET' })
  return unwrapSuccessData<AdminRoleListPage>(json)
}

export async function apiListRoleSelectOptions(): Promise<AdminRoleOption[]> {
  const json = await fetchApi('/api/admin/roles/select-options', { method: 'GET' })
  return unwrapSuccessData<AdminRoleOption[]>(json)
}

export async function apiGetRoleDetail(id: number, clientType = '1'): Promise<AdminRoleDetail> {
  const p = new URLSearchParams({ clientType })
  const json = await fetchApi(`/api/admin/roles/${id}?${p}`, { method: 'GET' })
  return unwrapSuccessData<AdminRoleDetail>(json)
}

export async function apiCreateRole(body: CreateAdminRoleRequest): Promise<AdminRoleRow> {
  const json = await fetchApi('/api/admin/roles', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<AdminRoleRow>(json)
}

export async function apiPatchRole(id: number, body: PatchAdminRoleRequest): Promise<AdminRoleRow> {
  const json = await fetchApi(`/api/admin/roles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<AdminRoleRow>(json)
}

/** 删除（或逻辑删除）角色；具体语义以后端为准 */
export async function apiDeleteRole(id: number): Promise<void> {
  await fetchApi(`/api/admin/roles/${id}`, { method: 'DELETE' })
}

export async function apiReplaceRoleMenuPermissions(
  id: number,
  clientType: string,
  body: ReplaceRoleOpsRequest,
): Promise<number[]> {
  const p = new URLSearchParams({ clientType })
  const json = await fetchApi(`/api/admin/roles/${id}/menu-permissions?${p}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
  const data = unwrapSuccessData<{ opIds: number[] }>(json)
  return data.opIds
}

/** 探测是否有角色授权（/api/admin/roles）权限：与 users 相同走管理员过滤器 */
export async function probeRolesAdminAccess(): Promise<boolean> {
  try {
    await apiListRoles({ page: 0, size: 1 })
    return true
  } catch (e) {
    if (e instanceof ApiException && e.status === 403) return false
    throw e
  }
}
