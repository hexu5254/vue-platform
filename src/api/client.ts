/** 统一 fetch：凭证、Accept、错误体与 401 UNAUTHORIZED 的全局处理 */
import { ApiException, isApiErrorBody, type ApiErrorBody, type ErrorCode } from '@/types/auth'

// 空字符串表示走当前站点（开发时常配合 Vite 代理到后端）
const API_BASE = import.meta.env.VITE_API_BASE ?? ''

/** 带 JSON 请求体时必须合并的头部（与后端 charset 约定一致） */
export const JSON_HDR = {
  'Content-Type': 'application/json;charset=UTF-8',
  Accept: 'application/json',
} as const

/** 无 body 的请求也带上 Accept，便于后端返回 JSON 错误体 */
const DEFAULT_HEADERS: HeadersInit = {
  Accept: 'application/json',
}

/** 由 main.ts 注册：仅「真·未登录」时清态跳转，登录失败 AUTH_FAILED 不会设此回调 */
let onUnauthorized: (() => void) | null = null

/** 收到 401 且 body.code === UNAUTHORIZED 时调用（登录失败 AUTH_FAILED 不触发） */
export function setUnauthorizedHandler(fn: () => void): void {
  onUnauthorized = fn
}

/** 读响应正文并尽量解析为对象；空 body 或非 JSON 时返回 {}，避免上层崩溃 */
export async function readApiJson(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return {}
  try {
    return JSON.parse(text) as unknown
  } catch {
    return {}
  }
}

/** 将任意解析结果规范成 ApiErrorBody；无法解析时按 HTTP 状态兜底 code/message */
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
 * 通用 JSON API：成功返回完整 JSON（含 success/data 包装）；失败抛 ApiException。
 * 注意：401 且 code 为 UNAUTHORIZED 时才触发全局处理，与登录 401 AUTH_FAILED 区分。
 */
export async function fetchApi(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include', // 必须携带 JSESSIONID 等 Cookie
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
    // 过滤器/控制器返回的「未登录」与登录页密码错误不是同一种 401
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
  // 204 无 body，不能调用 response.json()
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

/** 从 { success: true, data } 中取出 data；结构不符时抛错，供各 api 模块复用 */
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
