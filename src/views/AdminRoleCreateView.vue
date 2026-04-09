<script setup lang="ts">
/** 新建角色：POST 成功后跳转编辑页 */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { rolesApi } from '@/api/roles'
import { ApiException } from '@/types/auth'

import '@/assets/admin-users.css'

const router = useRouter()

const code = ref('')
const name = ref('')
const roleDesc = ref('')
const busy = ref(false)
const msg = ref('')

async function submit(): Promise<void> {
  msg.value = ''
  const c = code.value.trim().toLowerCase()
  const n = name.value.trim()
  if (!c) {
    msg.value = '请填写角色编码'
    return
  }
  if (!n) {
    msg.value = '请填写角色名称'
    return
  }
  busy.value = true
  try {
    const row = await rolesApi.create({
      code: c,
      name: n,
      roleDesc: roleDesc.value.trim() || null,
    })
    await router.replace({ name: 'AdminRolesEdit', params: { id: String(row.id) } })
  } catch (e) {
    msg.value = e instanceof ApiException ? e.message : '创建失败'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="admin-users-root">
    <header class="page-head">
      <div>
        <p class="eyebrow">管理端 · 授权</p>
        <h1 class="headline">新建角色</h1>
        <p class="sub">POST <code>/api/admin/roles</code>；编码将存为小写。</p>
      </div>
      <button type="button" class="btn-ghost" @click="router.back()">返回</button>
    </header>

    <div class="panel-card form-panel">
      <div class="form-grid">
        <label class="field">
          <span class="label">编码 *</span>
          <input v-model="code" class="inp" autocomplete="off" placeholder="如 custom_role" />
        </label>
        <label class="field">
          <span class="label">名称 *</span>
          <input v-model="name" class="inp" autocomplete="off" />
        </label>
        <label class="field full">
          <span class="label">描述</span>
          <textarea v-model="roleDesc" class="inp ta" rows="3" />
        </label>
      </div>
      <p v-if="msg" class="form-msg" :class="{ err: msg && !msg.includes('成功') }">{{ msg }}</p>
      <div class="form-actions">
        <button type="button" class="btn-primary" :disabled="busy" @click="submit">
          {{ busy ? '提交中…' : '创建' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.form-panel {
  padding: 1.25rem 1.35rem;
  max-width: 640px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.field.full {
  grid-column: 1 / -1;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--dash-muted);
}

.inp {
  font: inherit;
  font-size: 0.9rem;
  padding: 0.5rem 0.65rem;
  border-radius: 8px;
  border: 1px solid var(--dash-border);
  background: rgba(0, 0, 0, 0.2);
  color: var(--dash-text);
}

.inp.ta {
  resize: vertical;
  min-height: 72px;
}

.form-msg {
  margin: 1rem 0 0;
  font-size: 0.85rem;
  color: var(--dash-muted);
}

.form-msg.err {
  color: #ff8b8b;
}

.form-actions {
  margin-top: 1.25rem;
}

.btn-primary {
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  padding: 0.55rem 1.2rem;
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

.sub code {
  font-size: 0.78em;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--dash-border);
}
</style>
