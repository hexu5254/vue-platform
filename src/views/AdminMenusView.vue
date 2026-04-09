<script setup lang="ts">
/**
 * 菜单管理：树行列表、创建/编辑弹窗、每菜单操作定义编辑（含默认 VIEW）。
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { menusApi } from '@/api/menus'
import { ApiException } from '@/types/auth'
import type { AdminMenuOpUpsertItem, AdminMenuTreeRow, AdminPatchMenuBody } from '@/types/menuTree'

import '@/assets/admin-users.css'

const OP_PRESETS = ['ADD', 'EDIT', 'DELETE', 'VIEW', 'EXPORT', 'IMPORT'] as const

interface OpFormRow {
  key: string
  /** 已持久化的操作 id；新建为 null */
  dbId: number | null
  code: string
  name: string
  sequ: number
}

function newOpRowKey(): string {
  return `op-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function hasViewOpInRows(): boolean {
  return opEditRows.value.some((r) => r.code.trim().toUpperCase() === 'VIEW')
}

/** 编辑弹窗内保证至少有一条 VIEW（查看），新建保存后由接口 replace 写入默认 VIEW */
function ensureDefaultViewRow(): void {
  if (hasViewOpInRows()) return
  opEditRows.value.push({
    key: newOpRowKey(),
    dbId: null,
    code: 'VIEW',
    name: '查看',
    sequ: 0,
  })
}

function canRemoveOpRow(index: number): boolean {
  const row = opEditRows.value[index]
  if (!row) return false
  if (row.code.trim().toUpperCase() !== 'VIEW') return true
  const viewRows = opEditRows.value.filter((r) => r.code.trim().toUpperCase() === 'VIEW')
  return viewRows.length > 1
}

const MENU_TYPE_OPTIONS = [
  { value: '2', label: '员工端 (2)' },
  { value: '1', label: '管理端 (1)' },
  { value: '0', label: '全部 (0)' },
  { value: '3', label: '超管 (3)' },
]

const route = useRoute()
const router = useRouter()

const clientType = computed(() => {
  const q = route.query.clientType
  const s = typeof q === 'string' ? q : '1'
  return s === '2' ? '2' : '1'
})

const loading = ref(true)
const loadError = ref<string | null>(null)
const rows = ref<AdminMenuTreeRow[]>([])

const dialogOpen = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const dialogTitle = ref('')
const busySubmit = ref(false)
const formError = ref('')

const editingId = ref<number | null>(null)
const formName = ref('')
const formPath = ref('')
const formIcon = ref('')
const formSequ = ref(0)
const formMenuType = ref('2')
const formControlType = ref('')
/** 新建子菜单时的父 id；编辑时不用此字段 */
const formParentId = ref<number | null>(null)
const formStatus = ref('1')
const formClearParent = ref(false)
/** 编辑：填写则 PATCH parentId；留空则不调整父级（除非勾选 clearParent） */
const formNewParentId = ref<number | null>(null)

const opsLoading = ref(false)
const opEditRows = ref<OpFormRow[]>([])

const deleteConfirmOpen = ref(false)
const pendingDelete = ref<AdminMenuTreeRow | null>(null)
const deleteConfirmError = ref('')
const deleteBusy = ref(false)

function rowsWithDepth(list: AdminMenuTreeRow[]): { row: AdminMenuTreeRow; depth: number }[] {
  const byParent = new Map<number | null, AdminMenuTreeRow[]>()
  for (const r of list) {
    const k = r.parentId
    if (!byParent.has(k)) byParent.set(k, [])
    byParent.get(k)!.push(r)
  }
  for (const arr of byParent.values()) {
    arr.sort((a, b) => a.sequ - b.sequ || a.id - b.id)
  }
  const out: { row: AdminMenuTreeRow; depth: number }[] = []
  const walk = (parentId: number | null, depth: number) => {
    for (const r of byParent.get(parentId) ?? []) {
      out.push({ row: r, depth })
      walk(r.id, depth + 1)
    }
  }
  walk(null, 0)
  return out
}

const flatRows = computed(() => rowsWithDepth(rows.value))

function countDescendantMenus(parentId: number): number {
  let n = 0
  const walk = (pid: number) => {
    for (const { row } of flatRows.value) {
      if (row.parentId === pid) {
        n++
        walk(row.id)
      }
    }
  }
  walk(parentId)
  return n
}

async function loadRows(): Promise<void> {
  loading.value = true
  loadError.value = null
  try {
    rows.value = await menusApi.listTreeRows(clientType.value)
  } catch (e) {
    loadError.value = e instanceof ApiException ? e.message : '加载失败'
    rows.value = []
  } finally {
    loading.value = false
  }
}

watch(
  () => clientType.value,
  () => {
    void loadRows()
  },
  { immediate: true },
)

function goClientType(ct: '1' | '2'): void {
  void router.replace({ name: 'AdminMenus', query: { ...route.query, clientType: ct } })
}

function resetForm(): void {
  formError.value = ''
  editingId.value = null
  formName.value = ''
  formPath.value = ''
  formIcon.value = ''
  formSequ.value = 0
  formMenuType.value = '2'
  formControlType.value = ''
  formParentId.value = null
  formStatus.value = '1'
  formClearParent.value = false
  formNewParentId.value = null
  opsLoading.value = false
  opEditRows.value = []
}

function openCreateRoot(): void {
  resetForm()
  dialogMode.value = 'create'
  dialogTitle.value = '新建根菜单'
  formParentId.value = null
  dialogOpen.value = true
}

function openCreateChild(parent: AdminMenuTreeRow): void {
  resetForm()
  dialogMode.value = 'create'
  dialogTitle.value = `新建子菜单（父：${parent.name}）`
  formParentId.value = parent.id
  dialogOpen.value = true
}

async function openEdit(r: AdminMenuTreeRow): Promise<void> {
  resetForm()
  dialogMode.value = 'edit'
  dialogTitle.value = `编辑菜单 · ${r.name}`
  editingId.value = r.id
  formName.value = r.name
  formSequ.value = r.sequ
  formMenuType.value = '2'
  formStatus.value = '1'
  formClearParent.value = false
  formNewParentId.value = null
  dialogOpen.value = true
  opsLoading.value = true
  try {
    const [detail, defs] = await Promise.all([
      menusApi.get(r.id),
      menusApi.listOpDefinitions(r.id),
    ])
    formPath.value = detail.path ?? ''
    formIcon.value = detail.icon ?? ''
    formMenuType.value = detail.menuType || '2'
    formControlType.value = detail.controlType ?? ''
    formStatus.value = detail.status || '1'
    formSequ.value = detail.sequ
    opEditRows.value = defs
      .filter((d) => d.status === '1')
      .map((d) => ({
        key: `db-${d.id}`,
        dbId: d.id,
        code: d.code,
        name: d.name ?? '',
        sequ: d.sequ,
      }))
    ensureDefaultViewRow()
  } catch (e) {
    formError.value = e instanceof ApiException ? e.message : '加载菜单/操作定义失败'
    opEditRows.value = []
  } finally {
    opsLoading.value = false
  }
}

function addOpRow(): void {
  opEditRows.value.push({
    key: newOpRowKey(),
    dbId: null,
    code: '',
    name: '',
    sequ: opEditRows.value.length,
  })
}

function addPresetCode(code: string): void {
  const c = code.trim()
  if (!c) return
  const up = c.toUpperCase()
  if (opEditRows.value.some((r) => r.code.trim().toUpperCase() === up)) return
  opEditRows.value.push({
    key: newOpRowKey(),
    dbId: null,
    code: up,
    name: '',
    sequ: opEditRows.value.length,
  })
}

function removeOpRow(index: number): void {
  if (!canRemoveOpRow(index)) return
  opEditRows.value = opEditRows.value.filter((_, i) => i !== index)
}

function validateOpRowsForSubmit(): string | null {
  const seen = new Set<string>()
  for (const r of opEditRows.value) {
    const c = r.code.trim()
    if (!c) continue
    const k = c.toUpperCase()
    if (seen.has(k)) return `操作编码重复：${c}`
    seen.add(k)
  }
  if (!hasViewOpInRows()) return '须至少保留一条 VIEW（查看）操作码'
  return null
}

function buildOpReplacePayload(): AdminMenuOpUpsertItem[] {
  return opEditRows.value
    .filter((r) => r.code.trim() !== '')
    .map((r) => {
      const item: AdminMenuOpUpsertItem = {
        code: r.code.trim(),
        sequ: Number.isFinite(r.sequ) ? r.sequ : 0,
      }
      const nm = r.name.trim()
      if (nm) item.name = nm
      if (r.dbId != null) item.id = r.dbId
      return item
    })
}

function closeDialog(): void {
  dialogOpen.value = false
}

async function submitForm(): Promise<void> {
  formError.value = ''
  const name = formName.value.trim()
  if (!name) {
    formError.value = '名称不能为空'
    return
  }
  if (dialogMode.value === 'edit') {
    ensureDefaultViewRow()
    const opErr = validateOpRowsForSubmit()
    if (opErr) {
      formError.value = opErr
      return
    }
  }
  busySubmit.value = true
  try {
    const ct = clientType.value
    if (dialogMode.value === 'create') {
      const created = await menusApi.create({
        name,
        parentId: formParentId.value ?? undefined,
        path: formPath.value.trim() || undefined,
        icon: formIcon.value.trim() || undefined,
        menuType: formMenuType.value,
        clientType: ct,
        sequ: formSequ.value,
        controlType: formControlType.value.trim() || undefined,
      })
      await menusApi.replaceOpDefinitions(created.id, [{ code: 'VIEW', name: '查看', sequ: 0 }])
    } else if (editingId.value != null) {
      const body: AdminPatchMenuBody = {
        name,
        sequ: formSequ.value,
        menuType: formMenuType.value,
        status: formStatus.value,
        path: formPath.value.trim() === '' ? null : formPath.value.trim(),
        icon: formIcon.value.trim() === '' ? null : formIcon.value.trim(),
        controlType: formControlType.value.trim() === '' ? null : formControlType.value.trim(),
      }
      if (formClearParent.value) {
        body.clearParent = true
      } else {
        const np = formNewParentId.value
        if (typeof np === 'number' && Number.isFinite(np) && np > 0) {
          body.parentId = np
        }
      }
      await menusApi.patch(editingId.value, body)
      await menusApi.replaceOpDefinitions(editingId.value, buildOpReplacePayload())
    }
    closeDialog()
    await loadRows()
  } catch (e) {
    formError.value = e instanceof ApiException ? e.message : '保存失败'
  } finally {
    busySubmit.value = false
  }
}

function openDeleteConfirm(r: AdminMenuTreeRow): void {
  pendingDelete.value = r
  deleteConfirmError.value = ''
  deleteConfirmOpen.value = true
}

function closeDeleteConfirm(): void {
  if (deleteBusy.value) return
  deleteConfirmOpen.value = false
  pendingDelete.value = null
  deleteConfirmError.value = ''
}

async function confirmDeleteExecute(): Promise<void> {
  const r = pendingDelete.value
  if (!r) return
  deleteConfirmError.value = ''
  deleteBusy.value = true
  try {
    await menusApi.delete(r.id)
    closeDeleteConfirm()
    await loadRows()
  } catch (e) {
    deleteConfirmError.value = e instanceof ApiException ? e.message : '删除失败'
  } finally {
    deleteBusy.value = false
  }
}
</script>

<template>
  <div class="admin-users-root menu-admin-page">
    <header class="page-head">
      <div>
        <p class="eyebrow">管理端 · 菜单</p>
        <h1 class="headline">菜单主数据</h1>
        <p class="sub">
          维护名称、路径、排序与父子关系；编辑时可配置该菜单下的操作码（与角色授权勾选一致）。未出现在列表中的已启用操作会被逻辑停用。删除菜单将级联逻辑删除其全部子菜单及操作码。
        </p>
      </div>
      <div class="toolbar-right">
        <button type="button" class="btn-red" @click="openCreateRoot">新建根菜单</button>
      </div>
    </header>

    <div class="perm-client-tabs menu-tabs">
      <button
        type="button"
        class="perm-tab"
        :class="{ active: clientType === '1' }"
        @click="goClientType('1')"
      >
        Web 端 (clientType=1)
      </button>
      <button
        type="button"
        class="perm-tab"
        :class="{ active: clientType === '2' }"
        @click="goClientType('2')"
      >
        App 端 (clientType=2)
      </button>
    </div>

    <div class="panel-card">
      <div class="list-toolbar">
        <div class="toolbar-left">
          <span class="muted">共 {{ rows.length }} 条（当前端、启用）</span>
        </div>
        <div class="toolbar-right">
          <button type="button" class="btn-outline" :disabled="loading" @click="loadRows">刷新</button>
        </div>
      </div>

      <p v-if="loading" class="muted pad">加载中…</p>
      <p v-else-if="loadError" class="err pad">{{ loadError }}</p>
      <div v-else class="menu-table-wrap">
        <table class="menu-table">
          <thead>
            <tr>
              <th>名称</th>
              <th class="num">排序</th>
              <th class="actions">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="{ row, depth } in flatRows" :key="row.id">
              <td>
                <span class="indent" :style="{ paddingLeft: `${10 + depth * 18}px` }" />
                <span class="mono id-tag">#{{ row.id }}</span>
                {{ row.name }}
              </td>
              <td class="num">{{ row.sequ }}</td>
              <td class="actions">
                <button type="button" class="linkish" @click="openCreateChild(row)">子菜单</button>
                <button type="button" class="linkish" @click="openEdit(row)">编辑</button>
                <button type="button" class="linkish danger" @click="openDeleteConfirm(row)">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="flatRows.length === 0" class="muted pad">暂无菜单，可点击「新建根菜单」。</p>
      </div>
    </div>

    <dialog v-if="dialogOpen" class="menu-dialog" open @click.self="closeDialog">
      <div class="menu-dialog-card" @click.stop>
        <h2 class="dlg-title">{{ dialogTitle }}</h2>
        <p v-if="formError" class="err dlg-err">{{ formError }}</p>
        <label class="fld">
          <span>名称 *</span>
          <input v-model="formName" class="search-inp full" type="text" maxlength="128" />
        </label>
        <label class="fld">
          <span>排序 sequ</span>
          <input v-model.number="formSequ" class="search-inp narrow" type="number" />
        </label>
        <label class="fld">
          <span>menuType</span>
          <select v-model="formMenuType" class="select-like full">
            <option v-for="opt in MENU_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </label>
        <label class="fld">
          <span>path</span>
          <input v-model="formPath" class="search-inp full" type="text" placeholder="如 /home" />
        </label>
        <label class="fld">
          <span>icon（留空保存为默认侧栏图标；可填图片 http(s) 地址）</span>
          <input v-model="formIcon" class="search-inp full" type="text" />
        </label>
        <label class="fld">
          <span>controlType</span>
          <input v-model="formControlType" class="search-inp full" type="text" />
        </label>
        <template v-if="dialogMode === 'edit'">
          <label class="fld">
            <span>status</span>
            <select v-model="formStatus" class="select-like narrow">
              <option value="1">正常 (1)</option>
              <option value="0">删除/停用 (0)</option>
            </select>
          </label>
          <label class="fld row">
            <input v-model="formClearParent" type="checkbox" />
            <span>设为根菜单（clearParent）</span>
          </label>
          <label class="fld">
            <span>移动到父菜单 id（留空表示不改父级；勿与「设为根」同用）</span>
            <input
              v-model.number="formNewParentId"
              class="search-inp narrow"
              type="number"
              placeholder="可选"
            />
          </label>

          <div class="dlg-section">
            <h3 class="dlg-section-title">操作权限</h3>
            <p class="dlg-section-hint">
              对应表 <code>app_op_security</code>（默认行 groupId 为空）。保存后未列出的启用中操作将被停用；再次添加相同编码可恢复。
              <strong>须至少保留 VIEW（查看）</strong>；新建菜单保存时会自动写入默认 VIEW。
            </p>
            <p v-if="opsLoading" class="muted">加载操作定义…</p>
            <template v-else>
              <div class="op-presets">
                <span class="preset-label">快捷添加</span>
                <button
                  v-for="p in OP_PRESETS"
                  :key="p"
                  type="button"
                  class="preset-chip"
                  @click="addPresetCode(p)"
                >
                  {{ p }}
                </button>
              </div>
              <button type="button" class="btn-outline btn-tiny" @click="addOpRow">+ 自定义操作</button>
              <div class="op-table-wrap">
                <table v-if="opEditRows.length > 0" class="op-table">
                  <thead>
                    <tr>
                      <th>编码 *</th>
                      <th>名称</th>
                      <th class="w-sequ">排序</th>
                      <th class="w-del" />
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, idx) in opEditRows" :key="row.key">
                      <td>
                        <input v-model="row.code" class="search-inp full tight" type="text" maxlength="64" />
                      </td>
                      <td>
                        <input v-model="row.name" class="search-inp full tight" type="text" maxlength="128" />
                      </td>
                      <td class="w-sequ">
                        <input v-model.number="row.sequ" class="search-inp tight sequ-inp" type="number" />
                      </td>
                      <td class="w-del">
                        <button
                          type="button"
                          class="linkish danger"
                          :disabled="!canRemoveOpRow(idx)"
                          :title="!canRemoveOpRow(idx) ? '须至少保留一条 VIEW（查看）' : undefined"
                          @click="removeOpRow(idx)"
                        >
                          移除
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p v-else class="muted op-empty">暂无操作；可用快捷添加或「自定义操作」。</p>
              </div>
            </template>
          </div>
        </template>
        <div class="dlg-actions">
          <button type="button" class="btn-outline" @click="closeDialog">取消</button>
          <button type="button" class="btn-red" :disabled="busySubmit" @click="submitForm">
            {{ busySubmit ? '提交中…' : '保存' }}
          </button>
        </div>
      </div>
    </dialog>

    <dialog v-if="deleteConfirmOpen" class="menu-dialog" open @click.self="closeDeleteConfirm">
      <div class="menu-dialog-card menu-dialog-card-sm" @click.stop>
        <h2 class="dlg-title">确认删除菜单</h2>
        <p v-if="deleteConfirmError" class="err dlg-err">{{ deleteConfirmError }}</p>
        <p v-else-if="pendingDelete" class="dlg-confirm-body">
          确定逻辑删除「<strong>{{ pendingDelete.name }}</strong>」？将同时逻辑删除其
          <strong>所有子菜单</strong>（当前约 {{ countDescendantMenus(pendingDelete.id) }} 个）
          及<strong>全部相关操作码</strong>；角色授权中对应勾选将失效。
        </p>
        <div class="dlg-actions">
          <button type="button" class="btn-outline" :disabled="deleteBusy" @click="closeDeleteConfirm">
            取消
          </button>
          <button type="button" class="btn-red" :disabled="deleteBusy" @click="confirmDeleteExecute">
            {{ deleteBusy ? '删除中…' : '确认删除' }}
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.menu-admin-page .menu-tabs {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 1rem;
  border-bottom: 1px solid var(--dash-border);
  padding-bottom: 0;
}

.perm-tab {
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  padding: 0.5rem 1rem 0.65rem;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  background: none;
  color: var(--dash-muted);
  cursor: pointer;
}

.perm-tab:hover {
  color: var(--dash-text);
}

.perm-tab.active {
  color: #e8a0a0;
  border-bottom-color: #c73e3e;
}

.pad {
  padding: 1rem 1.1rem;
  margin: 0;
}

.menu-table-wrap {
  overflow-x: auto;
}

.menu-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
}

.menu-table th,
.menu-table td {
  padding: 0.55rem 1rem;
  border-bottom: 1px solid var(--dash-border);
  text-align: left;
}

.menu-table th {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--dash-muted);
  background: rgba(0, 0, 0, 0.2);
}

.menu-table .num {
  width: 4.5rem;
  text-align: right;
}

.menu-table .actions {
  width: 1%;
  white-space: nowrap;
}

.indent {
  display: inline-block;
  min-width: 0;
}

.id-tag {
  font-size: 0.72rem;
  opacity: 0.65;
  margin-right: 0.35rem;
}

.linkish {
  font: inherit;
  font-size: 0.8rem;
  padding: 0.15rem 0.45rem;
  margin-right: 0.35rem;
  border: none;
  background: none;
  color: #e8a0a0;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.linkish.danger {
  color: #ff8b8b;
}

.menu-dialog {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  border: none;
  background: rgba(0, 0, 0, 0.55);
}

.menu-dialog-card {
  width: min(640px, 100%);
  max-height: 90vh;
  overflow-y: auto;
  padding: 1.25rem 1.35rem;
  border-radius: 12px;
  background: var(--dash-panel);
  border: 1px solid var(--dash-border);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.45);
}

.menu-dialog-card-sm {
  width: min(440px, 100%);
  max-height: none;
}

.dlg-confirm-body {
  margin: 0 0 1rem;
  font-size: 0.88rem;
  line-height: 1.55;
  color: var(--dash-muted);
}

.dlg-confirm-body strong {
  color: var(--dash-text);
  font-weight: 600;
}

.dlg-title {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
  font-weight: 700;
}

.dlg-err {
  margin: 0 0 0.75rem;
  font-size: 0.85rem;
}

.fld {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-bottom: 0.75rem;
  font-size: 0.82rem;
  color: var(--dash-muted);
}

.fld.row {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.fld .full {
  width: 100%;
  max-width: none;
}

.fld .narrow {
  max-width: 8rem;
}

.dlg-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--dash-border);
}

.muted {
  color: var(--dash-muted);
}

.err {
  color: #ff8b8b;
}

.dlg-section {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--dash-border);
}

.dlg-section-title {
  margin: 0 0 0.35rem;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--dash-muted);
}

.dlg-section-hint {
  margin: 0 0 0.75rem;
  font-size: 0.78rem;
  line-height: 1.45;
  color: var(--dash-muted);
}

.dlg-section-hint code {
  font-size: 0.85em;
  padding: 0.05rem 0.3rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.06);
}

.op-presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin-bottom: 0.65rem;
}

.preset-label {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--dash-muted);
  margin-right: 0.25rem;
}

.preset-chip {
  font: inherit;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 0.25rem 0.5rem;
  border-radius: 6px;
  border: 1px solid var(--dash-border);
  background: rgba(255, 255, 255, 0.05);
  color: #e8a0a0;
  cursor: pointer;
}

.preset-chip:hover {
  border-color: rgba(228, 184, 106, 0.35);
}

.btn-tiny {
  font-size: 0.78rem !important;
  padding: 0.35rem 0.65rem !important;
  margin-bottom: 0.5rem;
}

.op-table-wrap {
  margin-top: 0.35rem;
  overflow-x: auto;
}

.op-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
}

.op-table th,
.op-table td {
  padding: 0.35rem 0.25rem 0.35rem 0;
  text-align: left;
  vertical-align: middle;
}

.op-table th {
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--dash-muted);
}

.op-table .tight {
  min-height: 32px;
  padding: 0.35rem 0.5rem;
  font-size: 0.82rem;
}

.op-table .sequ-inp {
  max-width: 4.5rem;
}

.op-table .w-sequ {
  width: 4.5rem;
}

.op-table .w-del {
  width: 1%;
  white-space: nowrap;
  padding-left: 0.35rem;
}

.op-empty {
  margin: 0.5rem 0 0;
  font-size: 0.82rem;
}
</style>
