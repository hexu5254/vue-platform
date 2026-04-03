import { defineStore } from 'pinia'
import { ref } from 'vue'
import { permissionsApi } from '@/api/permissions'
import { ApiException } from '@/types/auth'
import type { MenuVisibleNode } from '@/types/permissions'

/**
 * 后端「可见菜单树」，用于侧栏动态项（与 GET /api/permissions/menus/visible 对齐）。
 */
export const useMenusStore = defineStore('menus', () => {
  const clientType = ref('1')
  const tree = ref<MenuVisibleNode[]>([])
  const loading = ref(false)
  const loadError = ref<string | null>(null)
  const loadedOnce = ref(false)

  async function loadVisible(): Promise<void> {
    loading.value = true
    loadError.value = null
    try {
      tree.value = await permissionsApi.getVisibleMenus(clientType.value)
      loadedOnce.value = true
    } catch (e) {
      tree.value = []
      loadError.value = e instanceof ApiException ? e.message : '加载可见菜单失败'
    } finally {
      loading.value = false
    }
  }

  function reset(): void {
    tree.value = []
    loadError.value = null
    loadedOnce.value = false
  }

  return { clientType, tree, loading, loadError, loadedOnce, loadVisible, reset }
})
