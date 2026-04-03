/** 与后端一致：比较大小写不敏感；顺序不依赖 */
export function canOp(opCodes: string[], code: string): boolean {
  const c = code.trim().toLowerCase()
  return opCodes.some((x) => x.trim().toLowerCase() === c)
}
