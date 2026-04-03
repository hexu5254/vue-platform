import { fetchApi, unwrapSuccessData } from '@/api/client'
import type { MenuOpCodesDto, MenuVisibleNode } from '@/types/permissions'

export const permissionsApi = {
  getMenuOpCodes: (menuId: number) => apiGetMenuOpCodes(menuId),
  getMenuOpCodesBatch: (menuIds: number[]) => apiGetMenuOpCodesBatch(menuIds),
  getVisibleMenus: (clientType?: string) => apiGetVisibleMenus(clientType),
}

/** GET /api/permissions/menus/{menuId}/op-codes；菜单不存在 → 404 MENU_NOT_FOUND；无码 → 200 且 opCodes: [] */
export async function apiGetMenuOpCodes(menuId: number): Promise<MenuOpCodesDto> {
  const json = await fetchApi(`/api/permissions/menus/${menuId}/op-codes`, { method: 'GET' })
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
