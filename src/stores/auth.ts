import { defineStore } from 'pinia'
import { ref } from 'vue'
import { apiLogin, apiLogout, apiMe, apiRegister } from '@/api/auth'
import { ApiException } from '@/types/auth'
import type { LoginRequest, RegisterRequest, UserSessionDto } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserSessionDto | null>(null)
  const hydrated = ref(false)

  function clearUser(): void {
    user.value = null
  }

  /**
   * 首次进入受保护路由时恢复会话；公开路由不调用，避免无意义 /me。
   */
  async function hydrateFromMe(): Promise<void> {
    if (hydrated.value) return
    try {
      user.value = await apiMe()
    } catch {
      user.value = null
    } finally {
      hydrated.value = true
    }
  }

  async function login(payload: LoginRequest): Promise<void> {
    user.value = await apiLogin(payload)
    hydrated.value = true
  }

  /** 注册不建立会话：仅调接口，由页面跳转登录并预填 loginName */
  async function register(payload: RegisterRequest): Promise<UserSessionDto> {
    return apiRegister(payload)
  }

  async function logout(): Promise<void> {
    try {
      await apiLogout()
    } finally {
      user.value = null
      hydrated.value = true
    }
  }

  /** 401 UNAUTHORIZED 等场景：清用户态，保留 hydrated 避免对 /me 无限重试 */
  function onSessionExpired(): void {
    user.value = null
    hydrated.value = true
  }

  function apiErrorMessage(err: unknown): string {
    if (err instanceof ApiException) return err.message
    if (err instanceof Error) return err.message
    return '请求失败'
  }

  return {
    user,
    hydrated,
    clearUser,
    hydrateFromMe,
    login,
    register,
    logout,
    onSessionExpired,
    apiErrorMessage,
  }
})
