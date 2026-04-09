/** 菜单操作全局选项（下拉），供角色授权等页面使用 */
import { fetchApi, unwrapSuccessData } from '@/api/client'
import type { AdminMenuOpOption } from '@/types/menuOps'

export async function apiListMenuOpSelectOptions(clientType: string): Promise<AdminMenuOpOption[]> {
  const p = new URLSearchParams({ clientType: clientType || '1' })
  const json = await fetchApi(`/api/admin/menu-ops/select-options?${p}`, { method: 'GET' })
  return unwrapSuccessData<AdminMenuOpOption[]>(json)
}

export const menuOpsApi = {
  listSelectOptions: (clientType: string) => apiListMenuOpSelectOptions(clientType),
}
