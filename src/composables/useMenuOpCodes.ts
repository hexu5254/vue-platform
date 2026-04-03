import { ref, watch, type Ref } from 'vue'
import { apiGetMenuOpCodes } from '@/api/permissions'
import { ApiException } from '@/types/auth'

export type UseMenuOpCodesOptions = {
  /** 与后端 safe=true 对齐：仅当菜单对当前用户可见时才返回操作码 */
  safe?: boolean
  clientType?: string | (() => string | undefined)
}

/**
 * 在已登录路由内按 menuId 拉取操作码；换绑角色后同页可调用 reload()（T-ADM-4）。
 */
export function useMenuOpCodes(
  menuIdSource: Ref<number | undefined> | (() => number | undefined),
  options?: UseMenuOpCodesOptions,
) {
  const opCodes = ref<string[]>([])
  const loading = ref(false)
  const loadError = ref<string | null>(null)
  const menuNotFound = ref(false)
  const forbidden = ref(false)

  function resolveMenuId(): number | undefined {
    return typeof menuIdSource === 'function' ? menuIdSource() : menuIdSource.value
  }

  function resolveClientType(): string {
    const ct = options?.clientType
    if (typeof ct === 'function') {
      const v = ct()
      return v != null && v !== '' ? v : '1'
    }
    return ct != null && ct !== '' ? ct : '1'
  }

  async function reload(): Promise<void> {
    const menuId = resolveMenuId()
    if (menuId == null) {
      opCodes.value = []
      loadError.value = null
      menuNotFound.value = false
      forbidden.value = false
      return
    }
    loading.value = true
    loadError.value = null
    menuNotFound.value = false
    forbidden.value = false
    try {
      const dto = await apiGetMenuOpCodes(menuId, {
        safe: options?.safe === true,
        clientType: resolveClientType(),
      })
      opCodes.value = dto.opCodes ?? []
    } catch (e) {
      opCodes.value = []
      if (e instanceof ApiException && e.status === 404) {
        menuNotFound.value = true
        loadError.value = e.message
        return
      }
      if (e instanceof ApiException && e.status === 403) {
        forbidden.value = true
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

  return { opCodes, loading, loadError, menuNotFound, forbidden, reload }
}
