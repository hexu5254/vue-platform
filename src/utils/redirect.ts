/** 仅允许站内相对路径，避免 // 协议相对 URL 开放重定向 */
export function safeInternalPath(redirect: string): string | null {
  if (!redirect.startsWith('/')) return null
  if (redirect.startsWith('//')) return null
  return redirect
}
