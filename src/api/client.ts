import { ApiException, isApiErrorBody, type ApiErrorBody, type ErrorCode } from '@/types/auth'

const API_BASE = import.meta.env.VITE_API_BASE ?? ''

export const JSON_HDR = {
  'Content-Type': 'application/json;charset=UTF-8',
} as const

let onUnauthorized: (() => void) | null = null

/** 收到 401 且 body.code === UNAUTHORIZED 时调用（登录失败 AUTH_FAILED 不触发） */
export function setUnauthorizedHandler(fn: () => void): void {
  onUnauthorized = fn
}

export async function readApiJson(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return {}
  try {
    return JSON.parse(text) as unknown
  } catch {
    return {}
  }
}

function toErrorBody(json: unknown, status: number): ApiErrorBody {
  if (isApiErrorBody(json)) return json
  const code: ErrorCode = status === 401 ? 'UNAUTHORIZED' : 'VALIDATION_ERROR'
  return {
    success: false,
    code,
    message: status === 401 ? '未登录或会话已失效' : `请求失败 (${status})`,
  }
}

/**
 * 发起请求并解析 JSON。失败抛 ApiException；仅 UNAUTHORIZED 触发全局登出回调。
 */
export async function fetchApi(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body ? JSON_HDR : {}),
      ...init?.headers,
    },
  })
  const json = await readApiJson(res)
  if (!res.ok) {
    const body = toErrorBody(json, res.status)
    if (res.status === 401 && body.code === 'UNAUTHORIZED') {
      onUnauthorized?.()
    }
    throw new ApiException(res.status, body)
  }
  return json
}

export function unwrapSuccessData<T>(json: unknown): T {
  if (
    typeof json !== 'object' ||
    json === null ||
    (json as { success?: boolean }).success !== true ||
    !('data' in json)
  ) {
    throw new Error('无效的 API 成功响应')
  }
  return (json as { data: T }).data
}

export { API_BASE }
