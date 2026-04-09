/**
 * 判断当前菜单是否具备某操作码（用于按钮 v-if）。
 * 与后端约定：码比较大小写不敏感；opCodes 顺序无意义。
 */
export function canOp(opCodes: string[], code: string): boolean {
  const c = code.trim().toLowerCase()
  return opCodes.some((x) => x.trim().toLowerCase() === c)
}
