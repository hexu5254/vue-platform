<script setup lang="ts">
/** 角色列表：分页、编辑入口、删除；GET /api/admin/roles */
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { rolesApi } from '@/api/roles'
import { ApiException } from '@/types/auth'
import type { AdminRoleRow } from '@/types/roles'

import '@/assets/admin-users.css'

const router = useRouter()

const rows = ref<AdminRoleRow[]>([])
const totalElements = ref(0)
const page = ref(0)
const size = ref(10)
const sort = ref('sequ,asc')
const listLoading = ref(false)
const listError = ref<string | null>(null)

const totalPages = computed(() => Math.max(1, Math.ceil(totalElements.value / size.value)))

async function loadList(): Promise<void> {
  listLoading.value = true
  listError.value = null
  try {
    const data = await rolesApi.list({
      page: page.value,
      size: size.value,
      sort: sort.value,
    })
    rows.value = data.content ?? []
    totalElements.value = data.totalElements ?? 0
  } catch (e) {
    listError.value = e instanceof ApiException ? e.message : '加载角色列表失败'
    rows.value = []
  } finally {
    listLoading.value = false
  }
}

function prevPage(): void {
  if (page.value <= 0) return
  page.value -= 1
  void loadList()
}

function nextPage(): void {
  if (page.value + 1 >= totalPages.value) return
  page.value += 1
  void loadList()
}

function goEdit(r: AdminRoleRow): void {
  void router.push({ name: 'AdminRolesEdit', params: { id: String(r.id) } })
}

async function onDelete(r: AdminRoleRow): Promise<void> {
  if (!window.confirm(`确定将角色「${r.name}」标记为删除？`)) return
  try {
    await rolesApi.delete(r.id)
    await loadList()
  } catch (e) {
    alert(e instanceof ApiException ? e.message : '删除失败')
  }
}

onMounted(() => {
  void loadList()
})
</script>

<template>
  <div class="admin-users-root">
    <header class="page-head">
      <div>
        <p class="eyebrow">管理端 · 授权</p>
        <h1 class="headline">角色授权</h1>
        <p class="sub">对应 <code>/api/admin/roles</code>；菜单操作授权在编辑页维护。</p>
      </div>
      <RouterLink class="btn-primary" :to="{ name: 'AdminRolesNew' }">新建角色</RouterLink>
    </header>

    <div class="panel-card">
      <div class="list-toolbar">
        <div class="toolbar-left">
          <span v-if="listLoading" class="hint-inline">加载中…</span>
          <span v-else-if="listError" class="err-inline">{{ listError }}</span>
        </div>
        <div class="toolbar-right">
          <button type="button" class="btn-ghost" :disabled="listLoading" @click="loadList">刷新</button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>编码</th>
              <th>名称</th>
              <th>状态</th>
              <th>查看全部数据</th>
              <th class="col-actions">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.id">
              <td class="mono">{{ r.code }}</td>
              <td>{{ r.name }}</td>
              <td>{{ r.status }}</td>
              <td>{{ r.isViewAll }}</td>
              <td class="col-actions">
                <button type="button" class="linkish" @click="goEdit(r)">编辑</button>
                <button type="button" class="linkish danger" @click="onDelete(r)">删除</button>
              </td>
            </tr>
            <tr v-if="!listLoading && rows.length === 0">
              <td colspan="5" class="empty-cell">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <button type="button" class="btn-ghost" :disabled="page <= 0 || listLoading" @click="prevPage">
          上一页
        </button>
        <span class="pager-meta">第 {{ page + 1 }} / {{ totalPages }} 页 · 共 {{ totalElements }} 条</span>
        <button
          type="button"
          class="btn-ghost"
          :disabled="page + 1 >= totalPages || listLoading"
          @click="nextPage"
        >
          下一页
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.code {
  font-family: ui-monospace, monospace;
  font-size: 0.85em;
}

.hint-inline {
  font-size: 0.85rem;
  color: var(--dash-muted);
}

.err-inline {
  font-size: 0.85rem;
  color: #ff8b8b;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  padding: 0.55rem 1rem;
  border-radius: 8px;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  text-decoration: none;
  color: #1a1206;
  background: linear-gradient(145deg, var(--dash-accent) 0%, #c99840 100%);
  border: none;
  cursor: pointer;
}

.table-wrap {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
}

.data-table th,
.data-table td {
  padding: 0.65rem 1rem;
  text-align: left;
  border-bottom: 1px solid var(--dash-border);
}

.data-table th {
  font-weight: 600;
  color: var(--dash-muted);
  background: rgba(0, 0, 0, 0.2);
}

.mono {
  font-family: ui-monospace, monospace;
}

.col-actions {
  white-space: nowrap;
}

.linkish {
  font: inherit;
  font-size: 0.82rem;
  background: none;
  border: none;
  color: var(--dash-accent);
  cursor: pointer;
  margin-right: 0.65rem;
}

.linkish.danger {
  color: #ff8b8b;
}

.empty-cell {
  text-align: center;
  color: var(--dash-muted);
  padding: 2rem 1rem !important;
}

.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 0.85rem 1rem;
  border-top: 1px solid var(--dash-border);
}

.pager-meta {
  font-size: 0.82rem;
  color: var(--dash-muted);
}

.btn-ghost {
  font: inherit;
  font-size: 0.82rem;
  padding: 0.4rem 0.75rem;
  border-radius: 6px;
  border: 1px solid var(--dash-border);
  background: rgba(255, 255, 255, 0.04);
  color: var(--dash-muted);
  cursor: pointer;
}

.btn-ghost:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.sub code {
  font-size: 0.78em;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--dash-border);
}
</style>
