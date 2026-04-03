/**
 * 与后端认证 API JSON 契约对齐（camelCase）。
 * 数据模型：sm_user + sys_employee；登录名对应 sm_user.code，接口字段仍为 loginName。
 * 服务端 Session 存 IUser，属性名由 app.auth.session-attribute-name 配置（默认 user）——前端不依赖该键，只依赖 Cookie + HTTP。
 */

export interface RegisterRequest {
  loginName: string
  password: string
  displayName?: string | null
}

export interface LoginRequest {
  loginName: string
  password: string
}

/** 登录 / 注册(201) / GET /me 的 data 形态 */
export interface UserSessionDto {
  /** sm_user.id，与 sys_employee.id 一致 */
  userId: number
  /** sm_user.code */
  loginName: string
  displayName: string | null
}

export interface ApiSuccessBody<T> {
  success: true
  data: T
}

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'AUTH_FAILED'
  | 'UNAUTHORIZED'
  | 'USERNAME_TAKEN'
  | 'FORBIDDEN'
  | 'MENU_NOT_FOUND'
  | 'NOT_FOUND'

export interface ApiErrorBody {
  success: false
  code: ErrorCode
  message: string
  details?: unknown
}

/** POST /api/auth/logout 成功体：非 ApiSuccessBody，无 data 字段 */
export type LogoutResponse = { success: true }

export class ApiException extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody,
  ) {
    super(body.message)
    this.name = 'ApiException'
  }
}

export function isApiErrorBody(x: unknown): x is ApiErrorBody {
  return (
    typeof x === 'object' &&
    x !== null &&
    'success' in x &&
    (x as ApiErrorBody).success === false &&
    'code' in x &&
    'message' in x
  )
}
