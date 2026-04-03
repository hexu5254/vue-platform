import { ApiException, isApiErrorBody, type ApiErrorBody, type ErrorCode } from '@/types/auth'

const API_BASE = import.meta.env.VITE_API_BASE ?? ''

export const JSON_HDR = {
  'Content-Type': 'application/json;charset=UTF-8',
  Accept: 'application/json',
} as const

const DEFAULT_HEADERS: HeadersInit = {
  Accept: 'application/json',
}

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
  let code: ErrorCode =
    status === 401
      ? 'UNAUTHORIZED'
      : status === 403
        ? 'FORBIDDEN'
        : status === 404
          ? 'NOT_FOUND'
          : status === 409
            ? 'USERNAME_TAKEN'
            : 'VALIDATION_ERROR'
  const message =
    status === 401
      ? '未登录或会话已失效'
      : status === 403
        ? '无权限执行此操作'
        : status === 404
          ? '资源不存在'
          : status === 409
            ? '用户名已被使用'
            : `请求失败 (${status})`
  return { success: false, code, message }
}

/**
 * 发起请求并解析 JSON。失败抛 ApiException；仅 UNAUTHORIZED 触发全局登出回调。
 */
export async function fetchApi(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      ...DEFAULT_HEADERS,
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

/**
 * 适用于 **204 No Content** 的接口：成功时不解析 body；非 2xx 仍解析 JSON 错误体。
 * 若服务端对成功返回 **200 且无 body**，同样安全（readApiJson 得 {}）。
 */
export async function fetchApiNoContent(path: string, init?: RequestInit): Promise<void> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      ...DEFAULT_HEADERS,
      ...(init?.body ? JSON_HDR : {}),
      ...init?.headers,
    },
  })
  if (res.status === 204) return
  const json = await readApiJson(res)
  if (!res.ok) {
    const body = toErrorBody(json, res.status)
    if (res.status === 401 && body.code === 'UNAUTHORIZED') {
      onUnauthorized?.()
    }
    throw new ApiException(res.status, body)
  }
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
