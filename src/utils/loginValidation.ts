/** 与后端 loginName 规则一致；服务端会再 trim + 小写，前端可提示不区分大小写 */
export const LOGIN_NAME_PATTERN = /^[a-zA-Z0-9._@-]+$/

export function validateLoginName(raw: string): string | null {
  const s = raw.trim()
  if (s.length < 1 || s.length > 64) return '登录名长度应为 1～64'
  if (!LOGIN_NAME_PATTERN.test(s)) return '登录名仅允许字母、数字及 ._@-'
  return null
}

export function validatePassword(raw: string): string | null {
  const s = raw.trim()
  if (s.length < 1 || s.length > 128) return '密码长度应为 1～128'
  return null
}

/** 可选；全空白等价于不传；填写则 trim 后 ≤128 */
export function validateDisplayName(raw: string): string | null {
  const s = raw.trim()
  if (s.length === 0) return null
  if (s.length > 128) return '显示名长度不超过 128'
  return null
}
