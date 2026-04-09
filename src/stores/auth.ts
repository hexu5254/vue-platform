/**
 * 认证状态：与后端 Session（Cookie）配合；服务端 Session 属性名默认 user（IUser），前端不可见。
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { apiLogin, apiLogout, apiMe, apiRegister } from '@/api/auth'
import { useAdminStore } from '@/stores/admin'
import { useMenusStore } from '@/stores/menus'
import { ApiException } from '@/types/auth'
import type { LoginRequest, RegisterRequest, UserSessionDto } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  // 当前会话用户摘要（与 GET /me、登录返回同构）；null 表示未登录
  const user = ref<UserSessionDto | null>(null)
  // 是否已尝试过用 /me 恢复会话（公开路由不打 /me，故不能单靠 user 判断）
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
      // 401 等：视为未登录，由路由守卫决定去 Login
      user.value = null
    } finally {
      hydrated.value = true
    }
  }

  async function login(payload: LoginRequest): Promise<void> {
    user.value = await apiLogin(payload)
    hydrated.value = true // 已有有效会话，无需再 hydrate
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
      hydrated.value = true // 已明确结束会话，避免再次自动打 /me
      useAdminStore().reset()
      useMenusStore().reset()
    }
  }

  /** 401 UNAUTHORIZED 等场景：清用户态，保留 hydrated 避免对 /me 无限重试 */
  function onSessionExpired(): void {
    user.value = null
    hydrated.value = true
    useAdminStore().reset()
    useMenusStore().reset()
  }

  /** 表单/提示层统一取文案：优先后端 message */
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
