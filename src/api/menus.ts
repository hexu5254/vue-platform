import { fetchApi, unwrapSuccessData } from '@/api/client'
import type { AdminMenuTreeRow } from '@/types/menuTree'

export async function apiListMenuTreeRows(clientType: string): Promise<AdminMenuTreeRow[]> {
  const p = new URLSearchParams({ clientType: clientType || '1' })
  const json = await fetchApi(`/api/admin/menus/tree-rows?${p}`, { method: 'GET' })
  return unwrapSuccessData<AdminMenuTreeRow[]>(json)
}

export const menusApi = {
  listTreeRows: (clientType: string) => apiListMenuTreeRows(clientType),
}
