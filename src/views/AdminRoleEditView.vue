<script setup lang="ts">
/**
 * 角色元数据编辑：PATCH 名称/状态/数据范围；入口跳转菜单权限子页。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { rolesApi } from '@/api/roles'
import { ApiException } from '@/types/auth'
import type { AdminRoleDetail } from '@/types/roles'

import '@/assets/admin-users.css'

const router = useRouter()
const props = defineProps<{ id: string }>()

const ROLE_STATUS_OPTIONS = [
  { value: '0', label: '删除' },
  { value: '1', label: '正常' },
  { value: '2', label: '停用' },
] as const

const roleId = computed(() => {
  const n = Number(props.id)
  return Number.isFinite(n) ? n : NaN
})

const loading = ref(true)
const loadError = ref<string | null>(null)
const detail = ref<AdminRoleDetail | null>(null)

const editName = ref('')
const editStatus = ref('1')
const editViewAll = ref('0')
const clientType = ref('1')

const busyMeta = ref(false)
const msgMeta = ref('')

const assignedOpCount = computed(() => detail.value?.assignedOpIds?.length ?? 0)

async function load(): Promise<void> {
  if (!Number.isFinite(roleId.value)) {
    loadError.value = '无效的角色 ID'
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = null
  try {
    const d = await rolesApi.getDetail(roleId.value, clientType.value)
    detail.value = d
    editName.value = d.name ?? ''
    editStatus.value = d.status ?? '1'
    editViewAll.value = d.isViewAll ?? '0'
  } catch (e) {
    loadError.value = e instanceof ApiException ? e.message : '加载失败'
    detail.value = null
  } finally {
    loading.value = false
  }
}

watch(clientType, () => {
  if (Number.isFinite(roleId.value)) void load()
})

async function saveMeta(): Promise<void> {
  msgMeta.value = ''
  busyMeta.value = true
  try {
    const row = await rolesApi.patch(roleId.value, {
      name: editName.value.trim() || null,
      status: editStatus.value,
      isViewAll: editViewAll.value,
    })
    const cur = detail.value
    if (cur) {
      detail.value = {
        ...cur,
        name: row.name,
        status: row.status,
        isViewAll: row.isViewAll,
        sequ: row.sequ,
        code: row.code,
      }
    }
    msgMeta.value = '已保存'
  } catch (e) {
    msgMeta.value = e instanceof ApiException ? e.message : '保存失败'
  } finally {
    busyMeta.value = false
  }
}

function openMenuPermissions(): void {
  void router.push({
    name: 'AdminRoleMenuPermissions',
    params: { id: props.id },
    query: { clientType: clientType.value },
  })
}

onMounted(() => {
  void load()
})
</script>

<template>
  <div class="admin-users-root">
    <header class="page-head">
      <div>
        <p class="eyebrow">管理端 · 授权</p>
        <h1 class="headline">编辑角色</h1>
        <p v-if="detail" class="sub mono">#{{ detail.id }} · {{ detail.code }}</p>
      </div>
      <button type="button" class="btn-ghost" @click="router.back()">返回</button>
    </header>

    <p v-if="loading" class="hint">加载中…</p>
    <p v-else-if="loadError" class="err">{{ loadError }}</p>

    <template v-else-if="detail">
      <div class="panel-card block">
        <h2 class="block-title">基本信息</h2>
        <div class="form-grid">
          <label class="field">
            <span class="label">名称</span>
            <input v-model="editName" class="inp" />
          </label>
          <label class="field">
            <span class="label">状态</span>
            <select v-model="editStatus" class="inp sel">
              <option v-for="opt in ROLE_STATUS_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}（{{ opt.value }}）
              </option>
            </select>
          </label>
          <label class="field">
            <span class="label">查看全部数据 is_view_all</span>
            <input v-model="editViewAll" class="inp mono" placeholder="0 / 1" />
          </label>
        </div>
        <p v-if="msgMeta" class="msg" :class="{ err: msgMeta && !msgMeta.startsWith('已') }">{{ msgMeta }}</p>
        <button type="button" class="btn-primary" :disabled="busyMeta" @click="saveMeta">
          {{ busyMeta ? '保存中…' : '保存基本信息' }}
        </button>
      </div>

      <div class="panel-card block">
        <h2 class="block-title">菜单操作授权</h2>
        <p class="sub">
          在独立页面按左侧菜单树勾选操作（与图2类似）；提交仍为
          <code>PUT /api/admin/roles/{{ detail.id }}/menu-permissions</code> 的
          <code>opIds</code>。
        </p>
        <label class="field inline">
          <span class="label">进入配置前选择 clientType</span>
          <select v-model="clientType" class="inp sel">
            <option value="1">1 Web</option>
            <option value="2">2 App</option>
          </select>
        </label>
        <p class="hint" style="margin: 0 0 1rem; max-width: none">
          当前端下已分配操作数：<strong>{{ assignedOpCount }}</strong>（仅统计该 clientType）。
        </p>
        <button type="button" class="btn-primary" @click="openMenuPermissions">
          打开菜单权限配置页
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.block {
  padding: 1.25rem 1.35rem;
  margin-bottom: 1rem;
  max-width: 720px;
}

.block-title {
  margin: 0 0 1rem;
  font-size: 1rem;
  font-weight: 700;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field.inline {
  max-width: 280px;
  margin-bottom: 1rem;
}

.label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--dash-muted);
}

.inp {
  font: inherit;
  font-size: 0.88rem;
  padding: 0.5rem 0.65rem;
  border-radius: 8px;
  border: 1px solid var(--dash-border);
  background: rgba(0, 0, 0, 0.2);
  color: var(--dash-text);
}

.inp.sel {
  cursor: pointer;
}

.mono {
  font-family: ui-monospace, monospace;
}

.msg {
  font-size: 0.85rem;
  color: var(--dash-muted);
  margin: 0 0 0.75rem;
}

.msg.err {
  color: #ff8b8b;
}

.btn-primary {
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  padding: 0.55rem 1.1rem;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  color: #1a1206;
  background: linear-gradient(145deg, var(--dash-accent) 0%, #c99840 100%);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-ghost {
  font: inherit;
  font-size: 0.85rem;
  padding: 0.45rem 0.85rem;
  border-radius: 8px;
  border: 1px solid var(--dash-border);
  background: rgba(255, 255, 255, 0.04);
  color: var(--dash-muted);
  cursor: pointer;
}

.hint,
.err {
  margin: 0 0 1rem;
  font-size: 0.9rem;
}

.err {
  color: #ff8b8b;
}

.sub {
  margin: 0 0 0.75rem;
  font-size: 0.8rem;
  color: var(--dash-muted);
  line-height: 1.5;
}

.sub code {
  font-size: 0.85em;
  padding: 0.08rem 0.3rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--dash-border);
}
</style>
