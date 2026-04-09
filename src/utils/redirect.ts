/**
 * 登录/注册成功后的 redirect 安全校验：必须以单 / 开头且非 //。
 */
export function safeInternalPath(redirect: string): string | null {
  if (!redirect.startsWith('/')) return null
  if (redirect.startsWith('//')) return null
  return redirect
}
