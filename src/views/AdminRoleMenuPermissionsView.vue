<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { menusApi } from '@/api/menus'
import { menuOpsApi } from '@/api/menuOps'
import { rolesApi } from '@/api/roles'
import { ApiException } from '@/types/auth'
import type { AdminMenuTreeRow } from '@/types/menuTree'
import type { AdminMenuOpOption } from '@/types/menuOps'
import type { AdminRoleDetail } from '@/types/roles'

import '@/assets/admin-users.css'

interface MenuNode {
  id: number
  parentId: number | null
  name: string
  sequ: number
  children: MenuNode[]
}

const props = defineProps<{ id: string }>()

const route = useRoute()
const router = useRouter()

const roleId = computed(() => {
  const n = Number(props.id)
  return Number.isFinite(n) ? n : NaN
})

const clientType = computed(() => {
  const q = route.query.clientType
  const s = typeof q === 'string' ? q : '1'
  return s === '2' ? '2' : '1'
})

const loading = ref(true)
const loadError = ref<string | null>(null)
const detail = ref<AdminRoleDetail | null>(null)
const menuRows = ref<AdminMenuTreeRow[]>([])
const opOptions = ref<AdminMenuOpOption[]>([])
const selectedOpIds = ref<number[]>([])

const expandedIds = ref<Set<number>>(new Set())
const activeMenuId = ref<number | null>(null)
const busySave = ref(false)
const msgSave = ref('')

/** checkbox DOM：同步 indeterminate */
const menuCheckboxMap = new Map<number, HTMLInputElement>()

function buildMenuTree(rows: AdminMenuTreeRow[]): MenuNode[] {
  const nodes: MenuNode[] = rows.map((r) => ({
    id: r.id,
    parentId: r.parentId,
    name: r.name,
    sequ: r.sequ,
    children: [],
  }))
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const roots: MenuNode[] = []
  for (const n of nodes) {
    if (n.parentId == null) roots.push(n)
    else {
      const p = byId.get(n.parentId)
      if (p) p.children.push(n)
      else roots.push(n)
    }
  }
  const sortRec = (list: MenuNode[]) => {
    list.sort((a, b) => a.sequ - b.sequ || a.id - b.id)
    for (const x of list) sortRec(x.children)
  }
  sortRec(roots)
  return roots
}

const menuTree = computed(() => buildMenuTree(menuRows.value))

const nodeById = computed(() => {
  const m = new Map<number, MenuNode>()
  const walk = (n: MenuNode) => {
    m.set(n.id, n)
    for (const c of n.children) walk(c)
  }
  for (const r of menuTree.value) walk(r)
  return m
})

function flattenVisible(nodes: MenuNode[], depth: number, expanded: Set<number>): { node: MenuNode; depth: number }[] {
  const out: { node: MenuNode; depth: number }[] = []
  for (const n of nodes) {
    out.push({ node: n, depth })
    if (n.children.length > 0 && expanded.has(n.id)) {
      out.push(...flattenVisible(n.children, depth + 1, expanded))
    }
  }
  return out
}

const visibleRows = computed(() => flattenVisible(menuTree.value, 0, expandedIds.value))

function opsForMenu(menuId: number): AdminMenuOpOption[] {
  return opOptions.value.filter((o) => o.menuId === menuId).sort((a, b) => a.id - b.id)
}

function collectSubtreeOpIds(node: MenuNode): number[] {
  const ids = opsForMenu(node.id).map((o) => o.id)
  for (const c of node.children) ids.push(...collectSubtreeOpIds(c))
  return ids
}

function subtreeTriState(node: MenuNode): 'none' | 'some' | 'all' {
  const opIds = collectSubtreeOpIds(node)
  if (opIds.length === 0) return 'none'
  const set = new Set(selectedOpIds.value)
  let c = 0
  for (const id of opIds) if (set.has(id)) c++
  if (c === 0) return 'none'
  if (c === opIds.length) return 'all'
  return 'some'
}

function syncMenuCheckboxEl(menuId: number): void {
  const el = menuCheckboxMap.get(menuId)
  const node = nodeById.value.get(menuId)
  if (!el || !node) return
  const t = subtreeTriState(node)
  el.indeterminate = t === 'some'
  el.checked = t === 'all'
}

function registerMenuCheckbox(menuId: number, el: unknown): void {
  if (el instanceof HTMLInputElement) {
    menuCheckboxMap.set(menuId, el)
    syncMenuCheckboxEl(menuId)
  } else {
    menuCheckboxMap.delete(menuId)
  }
}

function onMenuSubtreeCheck(node: MenuNode, e: Event): void {
  const el = e.target as HTMLInputElement
  const opIds = collectSubtreeOpIds(node)
  if (opIds.length === 0) return
  if (el.checked) {
    selectedOpIds.value = [...new Set([...selectedOpIds.value, ...opIds])]
  } else {
    const rm = new Set(opIds)
    selectedOpIds.value = selectedOpIds.value.filter((id) => !rm.has(id))
  }
  nextTick(() => {
    for (const id of menuCheckboxMap.keys()) syncMenuCheckboxEl(id)
  })
}

function toggleExpand(menuId: number): void {
  const s = new Set(expandedIds.value)
  if (s.has(menuId)) s.delete(menuId)
  else s.add(menuId)
  expandedIds.value = s
}

function expandAllMenus(): void {
  const allParents = new Set<number>()
  for (const n of nodeById.value.values()) {
    if (n.children.length > 0) allParents.add(n.id)
  }
  if (allParents.size === 0) return
  if (expandedIds.value.size >= allParents.size) expandedIds.value = new Set()
  else expandedIds.value = new Set(allParents)
}

const activeMenu = computed(() =>
  activeMenuId.value == null ? null : nodeById.value.get(activeMenuId.value) ?? null,
)

const opsForActiveMenu = computed(() =>
  activeMenuId.value == null ? [] : opsForMenu(activeMenuId.value),
)

const orphanOpChoices = computed(() => {
  const optIds = new Set(opOptions.value.map((o) => o.id))
  return selectedOpIds.value
    .filter((id) => !optIds.has(id))
    .map((id) => ({ id, label: `操作 #${id}（已不在当前 clientType 列表）` }))
})

function opRightLabel(opt: AdminMenuOpOption): string {
  const nm = opt.name?.trim()
  return `允许 ${nm || opt.code}`
}

function setOpChecked(id: number, checked: boolean): void {
  if (checked) {
    if (!selectedOpIds.value.includes(id)) {
      selectedOpIds.value = [...selectedOpIds.value, id]
    }
  } else {
    selectedOpIds.value = selectedOpIds.value.filter((x) => x !== id)
  }
  nextTick(() => {
    for (const mid of menuCheckboxMap.keys()) syncMenuCheckboxEl(mid)
  })
}

function onOpCheckboxChange(id: number, e: Event): void {
  setOpChecked(id, (e.target as HTMLInputElement).checked)
}

function pickActiveMenuDefault(): void {
  const tree = menuTree.value
  if (tree.length === 0) {
    activeMenuId.value = null
    return
  }
  const firstWithOps = (nodes: MenuNode[]): number | null => {
    for (const n of nodes) {
      if (opsForMenu(n.id).length > 0) return n.id
      const d = firstWithOps(n.children)
      if (d != null) return d
    }
    return null
  }
  activeMenuId.value = firstWithOps(tree) ?? tree[0].id
}

function afterLoadExpandDefaults(): void {
  expandedIds.value = new Set(
    menuTree.value.filter((n) => n.children.length > 0).map((n) => n.id),
  )
  pickActiveMenuDefault()
}

async function loadAll(): Promise<void> {
  if (!Number.isFinite(roleId.value)) {
    loadError.value = '无效的角色 ID'
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = null
  msgSave.value = ''
  try {
    const ct = clientType.value
    const [d, rows, ops] = await Promise.all([
      rolesApi.getDetail(roleId.value, ct),
      menusApi.listTreeRows(ct),
      menuOpsApi.listSelectOptions(ct),
    ])
    detail.value = d
    menuRows.value = rows
    opOptions.value = ops
    selectedOpIds.value = [...(d.assignedOpIds ?? [])]
    afterLoadExpandDefaults()
    await nextTick()
    for (const id of menuCheckboxMap.keys()) syncMenuCheckboxEl(id)
  } catch (e) {
    loadError.value = e instanceof ApiException ? e.message : '加载失败'
    detail.value = null
  } finally {
    loading.value = false
  }
}

watch(
  () => [clientType.value, roleId.value] as const,
  () => {
    void loadAll()
  },
  { immediate: true },
)

watch(
  selectedOpIds,
  () => {
    void nextTick(() => {
      for (const id of menuCheckboxMap.keys()) syncMenuCheckboxEl(id)
    })
  },
  { deep: true },
)

async function save(): Promise<void> {
  msgSave.value = ''
  busySave.value = true
  try {
    const ids = await rolesApi.replaceMenuPermissions(roleId.value, clientType.value, {
      opIds: [...selectedOpIds.value],
    })
    selectedOpIds.value = [...ids]
    msgSave.value = '已保存；相关用户操作码缓存已失效'
    await loadAll()
  } catch (e) {
    msgSave.value = e instanceof ApiException ? e.message : '保存失败'
  } finally {
    busySave.value = false
  }
}

function goClientType(ct: '1' | '2'): void {
  void router.replace({
    name: 'AdminRoleMenuPermissions',
    params: { id: props.id },
    query: { ...route.query, clientType: ct },
  })
}

function goBackToRoleEdit(): void {
  void router.push({
    name: 'AdminRolesEdit',
    params: { id: props.id },
    query: { clientType: clientType.value },
  })
}

function selectMenu(menuId: number): void {
  activeMenuId.value = menuId
}
</script>

<template>
  <div class="admin-users-root perm-config-page">
    <header class="page-head perm-head">
      <div>
        <p class="eyebrow">管理端 · 授权</p>
        <h1 class="headline">菜单操作授权</h1>
        <p v-if="detail" class="sub mono">#{{ detail.id }} · {{ detail.code }}</p>
      </div>
      <div class="perm-head-actions">
        <button type="button" class="btn-ghost-sm" @click="goBackToRoleEdit">返回编辑角色</button>
      </div>
    </header>

    <div v-if="!loading && !loadError && detail" class="perm-client-tabs">
      <button
        type="button"
        class="perm-tab"
        :class="{ active: clientType === '1' }"
        @click="goClientType('1')"
      >
        Web 端菜单
      </button>
      <button
        type="button"
        class="perm-tab"
        :class="{ active: clientType === '2' }"
        @click="goClientType('2')"
      >
        App 端菜单
      </button>
    </div>

    <p v-if="loading" class="muted">加载中…</p>
    <p v-else-if="loadError" class="err">{{ loadError }}</p>

    <template v-else-if="detail">
      <div class="perm-split panel-card">
        <aside class="perm-tree-col">
          <div class="perm-tree-toolbar">
            <span class="perm-tree-title">菜单</span>
            <button type="button" class="perm-link" @click="expandAllMenus">展开 / 收起全部</button>
          </div>
          <div class="perm-tree-body">
            <div
              v-for="{ node, depth } in visibleRows"
              :key="node.id"
              class="perm-tree-row"
              :class="{ active: activeMenuId === node.id }"
              :style="{ paddingLeft: `${10 + depth * 16}px` }"
            >
              <button
                v-if="node.children.length > 0"
                type="button"
                class="perm-tree-arrow"
                aria-label="展开或收起"
                @click.stop="toggleExpand(node.id)"
              >
                {{ expandedIds.has(node.id) ? '▼' : '▶' }}
              </button>
              <span v-else class="perm-tree-arrow spacer" />
              <input
                type="checkbox"
                class="perm-menu-cb"
                :disabled="subtreeTriState(node) === 'none'"
                :ref="(el) => registerMenuCheckbox(node.id, el)"
                @change="onMenuSubtreeCheck(node, $event)"
              />
              <button type="button" class="perm-tree-label" @click="selectMenu(node.id)">
                {{ node.name }}
              </button>
            </div>
            <p v-if="visibleRows.length === 0" class="muted perm-tree-empty">暂无菜单数据</p>
          </div>
        </aside>
        <main class="perm-ops-col">
          <h2 class="perm-ops-heading">操作权限</h2>
          <p v-if="activeMenu" class="perm-ops-context">{{ activeMenu.name }}</p>
          <p v-else class="muted">请从左侧选择菜单</p>
          <div v-if="opsForActiveMenu.length > 0" class="perm-ops-list">
            <label v-for="opt in opsForActiveMenu" :key="opt.id" class="perm-op-row">
              <input
                type="checkbox"
                :checked="selectedOpIds.includes(opt.id)"
                @change="onOpCheckboxChange(opt.id, $event)"
              />
              <span>{{ opRightLabel(opt) }}</span>
            </label>
          </div>
          <p v-else-if="activeMenu" class="muted">该菜单下暂无可选操作</p>

          <div v-if="orphanOpChoices.length > 0" class="perm-orphan">
            <p class="perm-ops-heading" style="margin-top: 1.25rem">其它已选操作</p>
            <p class="muted" style="font-size: 0.8rem; margin-bottom: 0.5rem">
              以下 id 不在当前端可选列表中，取消勾选可移除。
            </p>
            <label v-for="o in orphanOpChoices" :key="'orphan-' + o.id" class="perm-op-row">
              <input
                type="checkbox"
                :checked="selectedOpIds.includes(o.id)"
                @change="onOpCheckboxChange(o.id, $event)"
              />
              <span>{{ o.label }}</span>
            </label>
          </div>

          <p
            v-if="msgSave"
            class="perm-save-msg"
            :class="{ bad: msgSave && !msgSave.startsWith('已') }"
          >
            {{ msgSave }}
          </p>
          <button type="button" class="btn-perm-save" :disabled="busySave" @click="save">
            {{ busySave ? '保存中…' : '保存菜单权限' }}
          </button>
        </main>
      </div>
    </template>
  </div>
</template>

<style scoped>
.perm-config-page {
  max-width: 1100px;
  margin: 0 auto;
}

.perm-head {
  align-items: flex-start;
}

.perm-head-actions {
  display: flex;
  gap: 0.5rem;
  flex-shrink: 0;
}

.perm-client-tabs {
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

.perm-split {
  display: grid;
  grid-template-columns: minmax(240px, 320px) 1fr;
  min-height: 420px;
  overflow: hidden;
}

@media (max-width: 720px) {
  .perm-split {
    grid-template-columns: 1fr;
  }
}

.perm-tree-col {
  border-right: 1px solid var(--dash-border);
  display: flex;
  flex-direction: column;
  min-height: 420px;
  background: rgba(0, 0, 0, 0.12);
}

.perm-tree-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.65rem 0.75rem;
  border-bottom: 1px solid var(--dash-border);
}

.perm-tree-title {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--dash-muted);
}

.perm-link {
  font: inherit;
  font-size: 0.78rem;
  padding: 0;
  border: none;
  background: none;
  color: #e8a0a0;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.perm-tree-body {
  flex: 1;
  overflow-y: auto;
  padding: 0.35rem 0 0.75rem;
}

.perm-tree-row {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 34px;
  padding-right: 0.5rem;
}

.perm-tree-row.active {
  background: rgba(199, 62, 62, 0.18);
}

.perm-tree-arrow {
  width: 1.35rem;
  flex-shrink: 0;
  border: none;
  padding: 0 0.1rem;
  cursor: pointer;
  background: none;
  font-size: 0.65rem;
  line-height: 1;
  color: var(--dash-muted);
}

.perm-tree-arrow.spacer {
  display: inline-block;
  width: 1.35rem;
  flex-shrink: 0;
  visibility: hidden;
}

.perm-menu-cb {
  flex-shrink: 0;
  accent-color: var(--dash-accent);
}

.perm-tree-label {
  flex: 1;
  min-width: 0;
  text-align: left;
  font: inherit;
  font-size: 0.86rem;
  padding: 0.2rem 0;
  border: none;
  background: none;
  color: var(--dash-text);
  cursor: pointer;
}

.perm-tree-empty {
  padding: 1rem 0.75rem;
  margin: 0;
}

.perm-ops-col {
  padding: 1rem 1.15rem 1.25rem;
}

.perm-ops-heading {
  margin: 0 0 0.35rem;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--dash-muted);
}

.perm-ops-context {
  margin: 0 0 1rem;
  font-size: 1rem;
  font-weight: 600;
  color: #e8a0a0;
}

.perm-ops-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.perm-op-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.88rem;
  cursor: pointer;
  color: var(--dash-text);
}

.perm-op-row input {
  accent-color: var(--dash-accent);
}

.perm-orphan {
  border-top: 1px solid var(--dash-border);
  padding-top: 0.25rem;
}

.perm-save-msg {
  margin: 1rem 0 0.5rem;
  font-size: 0.85rem;
  color: #7dffc4;
}

.perm-save-msg.bad {
  color: #ff8b8b;
}

.btn-perm-save {
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  padding: 0.55rem 1.15rem;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  color: #1a1206;
  background: linear-gradient(145deg, var(--dash-accent) 0%, #c99840 100%);
}

.btn-perm-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
