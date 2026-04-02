import { fetchApi, unwrapSuccessData } from '@/api/client'
import type { LoginRequest, RegisterRequest, UserSessionDto } from '@/types/auth'

export const authApi = {
  register: (body: RegisterRequest) => apiRegister(body),
  login: (body: LoginRequest) => apiLogin(body),
  logout: () => apiLogout(),
  me: () => apiMe(),
}

export async function apiRegister(body: RegisterRequest): Promise<UserSessionDto> {
  const json = await fetchApi('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<UserSessionDto>(json)
}

export async function apiLogin(body: LoginRequest): Promise<UserSessionDto> {
  const json = await fetchApi('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  return unwrapSuccessData<UserSessionDto>(json)
}

export async function apiMe(): Promise<UserSessionDto> {
  const json = await fetchApi('/api/auth/me', { method: 'GET' })
  return unwrapSuccessData<UserSessionDto>(json)
}

export async function apiLogout(): Promise<void> {
  const json = await fetchApi('/api/auth/logout', { method: 'POST' })
  if (
    typeof json !== 'object' ||
    json === null ||
    (json as { success?: boolean }).success !== true
  ) {
    throw new Error('登出响应异常')
  }
}
