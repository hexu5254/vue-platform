/**
 * 登录/注册/管理创建共用的前端校验（减少 400）；与后端 Bean Validation 对齐。
 */
/** 与后端 loginName 规则一致；匹配 sm_user.code，大小写不敏感 */
export const LOGIN_NAME_PATTERN = /^[a-zA-Z0-9._@-]+$/

export function validateLoginName(raw: string): string | null {
  const s = raw.trim()
  if (s.length < 1 || s.length > 64) return '登录名长度应为 1～64'
  if (!LOGIN_NAME_PATTERN.test(s)) return '登录名仅允许字母、数字及 ._@-'
  return null
}

/** 长度与后端一致；服务端校验顺序：BCrypt → SHA-256(hex) → MD5(hex)，前端无需实现 */
export function validatePassword(raw: string): string | null {
  const s = raw.trim()
  if (s.length < 1 || s.length > 128) return '密码长度应为 1～128'
  return null
}

/** 管理端创建用户：与注册不同，后端要求最少 8 位（§8.4） */
export function validateAdminCreatePassword(raw: string): string | null {
  const s = raw.trim()
  if (s.length < 8 || s.length > 128) return '密码长度应为 8～128'
  return null
}

/** 可选；全空白等价于不传；填写则 trim 后 ≤128 */
export function validateDisplayName(raw: string): string | null {
  const s = raw.trim()
  if (s.length === 0) return null
  if (s.length > 128) return '显示名长度不超过 128'
  return null
}
