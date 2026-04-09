/**
 * 管理端菜单树、分配树、操作定义 CRUD（/api/admin/menus*）。
 */
import { fetchApi, unwrapSuccessData } from '@/api/client'
import type {
  AdminCreateMenuBody,
  AdminMenuAssignNode,
  AdminMenuOpDef,
  AdminMenuOpUpsertItem,
  AdminMenuRow,
  AdminMenuTreeRow,
  AdminPatchMenuBody,
} from '@/types/menuTree'

export async function apiListMenuTreeRows(clientType: string): Promise<AdminMenuTreeRow[]> {
  const p = new URLSearchParams({ clientType: clientType || '1' })
  const json = await fetchApi(`/api/admin/menus/tree-rows?${p}`, { method: 'GET' })
  return unwrapSuccessData<AdminMenuTreeRow[]>(json)
}

/** 一次拉取「菜单树 + 每节点 operations」（M2） */
export async function apiGetMenuAssignTree(clientType: string): Promise<AdminMenuAssignNode[]> {
  const p = new URLSearchParams({ clientType: clientType || '1' })
  const json = await fetchApi(`/api/admin/menus/assign-tree?${p}`, { method: 'GET' })
  return unwrapSuccessData<AdminMenuAssignNode[]>(json)
}

export async function apiCreateMenu(body: AdminCreateMenuBody): Promise<AdminMenuRow> {
  const json = await fetchApi('/api/admin/menus', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<AdminMenuRow>(json)
}

export async function apiPatchMenu(id: number, body: AdminPatchMenuBody): Promise<AdminMenuRow> {
  const json = await fetchApi(`/api/admin/menus/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<AdminMenuRow>(json)
}

/** 删除成功时后端仍可能返回带 data 的 JSON，此处统一 unwrap 以校验 success */
export async function apiDeleteMenu(id: number): Promise<void> {
  const json = await fetchApi(`/api/admin/menus/${id}`, { method: 'DELETE' })
  unwrapSuccessData<{ success: boolean }>(json)
}

export async function apiGetMenu(id: number): Promise<AdminMenuRow> {
  const json = await fetchApi(`/api/admin/menus/${id}`, { method: 'GET' })
  return unwrapSuccessData<AdminMenuRow>(json)
}

export async function apiListMenuOpDefinitions(menuId: number): Promise<AdminMenuOpDef[]> {
  const json = await fetchApi(`/api/admin/menus/${menuId}/op-definitions`, { method: 'GET' })
  return unwrapSuccessData<AdminMenuOpDef[]>(json)
}

export async function apiReplaceMenuOpDefinitions(
  menuId: number,
  items: AdminMenuOpUpsertItem[],
): Promise<AdminMenuOpDef[]> {
  const json = await fetchApi(`/api/admin/menus/${menuId}/op-definitions`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
  return unwrapSuccessData<AdminMenuOpDef[]>(json)
}

export const menusApi = {
  listTreeRows: (clientType: string) => apiListMenuTreeRows(clientType),
  getMenuAssignTree: (clientType: string) => apiGetMenuAssignTree(clientType),
  get: (id: number) => apiGetMenu(id),
  listOpDefinitions: (menuId: number) => apiListMenuOpDefinitions(menuId),
  replaceOpDefinitions: (menuId: number, items: AdminMenuOpUpsertItem[]) =>
    apiReplaceMenuOpDefinitions(menuId, items),
  create: (body: AdminCreateMenuBody) => apiCreateMenu(body),
  patch: (id: number, body: AdminPatchMenuBody) => apiPatchMenu(id, body),
  delete: (id: number) => apiDeleteMenu(id),
}
