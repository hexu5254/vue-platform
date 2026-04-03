/** 与后端 AdminMenuTreeRowDto 一致 */
export interface AdminMenuTreeRow {
  id: number
  parentId: number | null
  name: string
  sequ: number
}
