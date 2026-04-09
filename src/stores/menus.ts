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
      // 失败时清空树，侧栏仍可显示固定项（首页、管理入口）
      tree.value = await permissionsApi.getVisibleMenus(clientType.value)
      loadedOnce.value = true
    } catch (e) {
      tree.value = []
      loadError.value = e instanceof ApiException ? e.message : '加载可见菜单失败'
    } finally {
      loading.value = false
    }
  }

  /** 登出或会话失效时调用，避免下一账号看到旧菜单树 */
  function reset(): void {
    tree.value = []
    loadError.value = null
    loadedOnce.value = false
  }

  return { clientType, tree, loading, loadError, loadedOnce, loadVisible, reset }
})
