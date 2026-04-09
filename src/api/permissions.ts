/**
 * 权限：单菜单/批量操作码、可见菜单树（/api/permissions/*）。
 */
import { fetchApi, unwrapSuccessData } from '@/api/client'
import type { MenuOpCodesDto, MenuVisibleNode } from '@/types/permissions'

export const permissionsApi = {
  getMenuOpCodes: (menuId: number, options?: GetMenuOpCodesOptions) => apiGetMenuOpCodes(menuId, options),
  getMenuOpCodesBatch: (menuIds: number[]) => apiGetMenuOpCodesBatch(menuIds),
  getVisibleMenus: (clientType?: string) => apiGetVisibleMenus(clientType),
}

export type GetMenuOpCodesOptions = {
  /** M4.1：先校验菜单在当前用户可见集中，否则 403 */
  safe?: boolean
  clientType?: string
}

/** GET /api/permissions/menus/{menuId}/op-codes；菜单不存在 → 404；safe=true 且不可见 → 403 */
export async function apiGetMenuOpCodes(
  menuId: number,
  options?: GetMenuOpCodesOptions,
): Promise<MenuOpCodesDto> {
  const p = new URLSearchParams()
  if (options?.safe) p.set('safe', 'true')
  if (options?.clientType != null && options.clientType !== '') {
    p.set('clientType', options.clientType)
  }
  const qs = p.toString()
  const json = await fetchApi(
    `/api/permissions/menus/${menuId}/op-codes${qs ? `?${qs}` : ''}`,
    { method: 'GET' },
  )
  return unwrapSuccessData<MenuOpCodesDto>(json)
}

/** GET /api/permissions/menus/op-codes?ids=1,2,3；最多 50 个；无效 id 对应 key 为 [] */
export async function apiGetMenuOpCodesBatch(menuIds: number[]): Promise<Record<string, string[]>> {
  if (menuIds.length > 50) throw new Error('最多 50 个菜单 id')
  const q = new URLSearchParams({ ids: menuIds.join(',') })
  const json = await fetchApi(`/api/permissions/menus/op-codes?${q}`, { method: 'GET' })
  return unwrapSuccessData<Record<string, string[]>>(json)
}

/** GET /api/permissions/menus/visible?clientType=1 */
export async function apiGetVisibleMenus(clientType = '1'): Promise<MenuVisibleNode[]> {
  const q = new URLSearchParams({ clientType })
  const json = await fetchApi(`/api/permissions/menus/visible?${q}`, { method: 'GET' })
  return unwrapSuccessData<MenuVisibleNode[]>(json)
}
