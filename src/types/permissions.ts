/** GET /api/permissions/menus/{menuId}/op-codes 的 data 形态（menuId 序列化可能为 string） */
export interface MenuOpCodesDto {
  menuId: number | string
  opCodes: string[]
}
