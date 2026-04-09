import { defineStore } from 'pinia'
import { ref } from 'vue'
import { probeAdminAccess } from '@/api/admin'

/**
 * 管理端入口显隐：通过列表探测（§8.1）；登出时 reset。
 */
export const useAdminStore = defineStore('admin', () => {
  /** null：尚未探测；true/false：最近一次探测结果（登出后 reset 回 null） */
  const isAdmin = ref<boolean | null>(null)
  const probing = ref(false)

  function reset(): void {
    isAdmin.value = null
    probing.value = false
  }

  async function ensureProbed(): Promise<boolean> {
    if (isAdmin.value !== null) return isAdmin.value
    probing.value = true
    try {
      isAdmin.value = await probeAdminAccess()
      return isAdmin.value
    } finally {
      probing.value = false
    }
  }

  return { isAdmin, probing, reset, ensureProbed }
})
