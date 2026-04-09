/** 认证相关 REST：路径与手册一致；会话由 Cookie 维护，不在前端存 token */
import { fetchApi, unwrapSuccessData } from '@/api/client'
import type { LoginRequest, RegisterRequest, UserSessionDto } from '@/types/auth'

/** 命名空间导出，便于与对接文档中的 `authApi` 示例对照 */
export const authApi = {
  register: (body: RegisterRequest) => apiRegister(body),
  login: (body: LoginRequest) => apiLogin(body),
  logout: () => apiLogout(),
  me: () => apiMe(),
}

/**
 * POST /api/auth/register → 201 Created，ApiSuccessBody<UserSessionDto>。
 * 不建立会话，成功后须再调 login。
 */
export async function apiRegister(body: RegisterRequest): Promise<UserSessionDto> {
  // fetchApi 将 2xx（含 201）视为成功
  const json = await fetchApi('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<UserSessionDto>(json)
}

/**
 * POST /api/auth/login → 200，Set-Cookie 建立新会话（旧会话会先失效）。
 * 401 + AUTH_FAILED：账号或密码错误（对外统一文案，含锁定/状态等非正常）。
 */
export async function apiLogin(body: LoginRequest): Promise<UserSessionDto> {
  const json = await fetchApi('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<UserSessionDto>(json)
}

/** GET /api/auth/me → 需登录；401 + UNAUTHORIZED */
export async function apiMe(): Promise<UserSessionDto> {
  const json = await fetchApi('/api/auth/me', { method: 'GET' })
  return unwrapSuccessData<UserSessionDto>(json)
}

/**
 * POST /api/auth/logout → 200，体为 { success: true }（手册 §3.4，无 data）。
 * 白名单内可匿名调，仍建议携带 Cookie 以销毁服务端 Session。
 */
export async function apiLogout(): Promise<void> {
  // 成功体无 data 字段，unwrapSuccessData 不适用，需单独校验 success
  const json = await fetchApi('/api/auth/logout', { method: 'POST' })
  if (
    typeof json !== 'object' ||
    json === null ||
    (json as { success?: boolean }).success !== true
  ) {
    throw new Error('登出响应异常')
  }
}
