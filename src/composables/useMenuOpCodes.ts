import { ref, watch, type Ref } from 'vue'
import { apiGetMenuOpCodes } from '@/api/permissions'
import { ApiException } from '@/types/auth'

/**
 * 在已登录路由内按 menuId 拉取操作码；换绑角色后同页可调用 reload()（T-ADM-4）。
 */
export function useMenuOpCodes(menuIdSource: Ref<number | undefined> | (() => number | undefined)) {
  const opCodes = ref<string[]>([])
  const loading = ref(false)
  const loadError = ref<string | null>(null)
  const menuNotFound = ref(false)

  function resolveMenuId(): number | undefined {
    return typeof menuIdSource === 'function' ? menuIdSource() : menuIdSource.value
  }

  async function reload(): Promise<void> {
    const menuId = resolveMenuId()
    if (menuId == null) {
      opCodes.value = []
      loadError.value = null
      menuNotFound.value = false
      return
    }
    loading.value = true
    loadError.value = null
    menuNotFound.value = false
    try {
      const dto = await apiGetMenuOpCodes(menuId)
      opCodes.value = dto.opCodes ?? []
    } catch (e) {
      opCodes.value = []
      if (e instanceof ApiException && e.status === 404) {
        menuNotFound.value = true
        loadError.value = e.message
        return
      }
      loadError.value = e instanceof ApiException ? e.message : '加载操作码失败'
    } finally {
      loading.value = false
    }
  }

  watch(
    () => resolveMenuId(),
    () => {
      void reload()
    },
    { immediate: true },
  )

  return { opCodes, loading, loadError, menuNotFound, reload }
}
