<script setup lang="ts">
/**
 * 管理端用户列表：分页、状态筛选、关键词；对接 GET /api/admin/users。
 */
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import { useAuthStore } from '@/stores/auth'
import { ApiException } from '@/types/auth'
import type { AdminUserRow } from '@/types/admin'

import '@/assets/admin-users.css'

const router = useRouter()
const auth = useAuthStore()

const rows = ref<AdminUserRow[]>([])
const totalElements = ref(0)
const page = ref(0)
const size = ref(10)
const sort = ref('code,asc')
const listLoading = ref(false)
const listError = ref<string | null>(null)

/** 状态筛：默认不含已删 / 仅正常 / 仅已删 */
const statusScope = ref<'active' | 'normal' | 'deleted'>('active')
const keywordInput = ref('')

const totalPages = computed(() => Math.max(1, Math.ceil(totalElements.value / size.value)))

function statusQueryParam(): string | undefined {
  if (statusScope.value === 'normal') return '1'
  if (statusScope.value === 'deleted') return '0'
  return undefined
}

async function loadList(): Promise<void> {
  listLoading.value = true
  listError.value = null
  try {
    const kw = keywordInput.value.trim()
    const data = await adminApi.listUsers({
      page: page.value,
      size: size.value,
      sort: sort.value,
      ...(statusQueryParam() !== undefined ? { status: statusQueryParam() } : {}),
      ...(kw !== '' ? { keyword: kw } : {}),
    })
    rows.value = data.content ?? []
    totalElements.value = data.totalElements ?? 0
  } catch (e) {
    listError.value = e instanceof ApiException ? e.message : '加载用户列表失败'
    rows.value = []
  } finally {
    listLoading.value = false
  }
}

function onSearch(): void {
  page.value = 0
  void loadList()
}

function onStatusScopeChange(): void {
  page.value = 0
  void loadList()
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

async function onDelete(u: AdminUserRow): Promise<void> {
  if (!window.confirm(`确定删除用户「${u.code}」？`)) return
  try {
    await adminApi.deleteUser(u.id)
    await loadList()
  } catch (e) {
    alert(e instanceof ApiException ? e.message : '删除失败')
  }
}

function goToEdit(u: AdminUserRow): void {
  void router.push({ name: 'AdminUsersEdit', params: { id: String(u.id) } })
}

onMounted(() => {
  void loadList()
})
</script>

<template>
  <div class="admin-users-root">
    <header class="page-head">
      <div>
        <p class="eyebrow">管理端 · 用户</p>
        <h1 class="headline">用户管理</h1>
        <p class="sub">列表、新建与修改分页面；关键词同时匹配登录名与姓名（后端 ILIKE）。</p>
      </div>
    </header>

    <section class="panel-card">
      <div class="list-toolbar">
        <div class="toolbar-left">
          <select v-model="statusScope" class="select-like" @change="onStatusScopeChange">
            <option value="active">全部（不含已删除）</option>
            <option value="normal">仅正常</option>
            <option value="deleted">仅已删除</option>
          </select>
          <select class="select-like" aria-label="搜索字段" disabled title="关键词同时匹配登录名与姓名">
            <option>登录名 / 姓名</option>
          </select>
          <input
            v-model="keywordInput"
            class="search-inp"
            type="search"
            placeholder="登录名或姓名"
            autocomplete="off"
            @keydown.enter.prevent="onSearch"
          />
          <button type="button" class="btn-outline" @click="onSearch">查询</button>
        </div>
        <div class="toolbar-right">
          <RouterLink class="btn-red" :to="{ name: 'AdminUsersNew' }">新增用户</RouterLink>
          <button
            type="button"
            class="btn-outline"
            disabled
            title="未对接后端"
          >
            导入
          </button>
          <button
            type="button"
            class="btn-outline"
            disabled
            title="未对接后端"
          >
            导出
          </button>
          <button
            type="button"
            class="btn-outline"
            :disabled="listLoading"
            title="刷新"
            @click="loadList"
          >
            刷新
          </button>
        </div>
      </div>

      <p v-if="listError" class="err">{{ listError }}</p>
      <p v-if="listLoading" class="muted" style="padding: 1rem 1.1rem">加载中…</p>
      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>登录账号</th>
              <th>姓名</th>
              <th>状态</th>
              <th>角色</th>
              <th style="width: 10rem">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in rows" :key="u.id">
              <td class="mono">{{ u.id }}</td>
              <td class="mono">{{ u.code }}</td>
              <td class="name-cell">{{ u.name ?? '—' }}</td>
              <td class="mono">{{ u.status }}</td>
              <td class="muted" style="font-size: 0.8rem">
                {{ u.roleNames?.length ? u.roleNames.join('、') : '—' }}
              </td>
              <td>
                <button type="button" class="link" @click="goToEdit(u)">修改</button>
                <button
                  type="button"
                  class="link danger"
                  :disabled="auth.user?.userId === u.id"
                  @click="onDelete(u)"
                >
                  删除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager-bar">
        <span>第 {{ page + 1 }} / {{ totalPages }} 页，共 {{ totalElements }} 条</span>
        <button type="button" class="btn-outline" :disabled="page <= 0" @click="prevPage">上一页</button>
        <button type="button" class="btn-outline" :disabled="page + 1 >= totalPages" @click="nextPage">
          下一页
        </button>
      </div>
    </section>
  </div>
</template>
