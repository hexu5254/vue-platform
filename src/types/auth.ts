export interface RegisterRequest {
  loginName: string
  password: string
  displayName?: string | null
}

export interface LoginRequest {
  loginName: string
  password: string
}

export interface UserSessionDto {
  userId: number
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

export interface ApiErrorBody {
  success: false
  code: ErrorCode
  message: string
  details?: unknown
}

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
