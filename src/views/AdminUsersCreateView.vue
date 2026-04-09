<script setup lang="ts">
/** 管理端新建用户：POST /api/admin/users，密码≥8，code 存小写 */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import { ApiException } from '@/types/auth'
import {
  validateAdminCreatePassword,
  validateDisplayName,
  validateLoginName,
} from '@/utils/loginValidation'

import '@/assets/admin-users.css'

const router = useRouter()

const createLoginName = ref('')
const createPassword = ref('')
const createDisplayName = ref('')
const createBusy = ref(false)
const createError = ref<string | null>(null)
async function onCreate(): Promise<void> {
  createError.value = null
  const ln = validateLoginName(createLoginName.value)
  if (ln) {
    createError.value = ln
    return
  }
  const pw = validateAdminCreatePassword(createPassword.value)
  if (pw) {
    createError.value = pw
    return
  }
  const dn = validateDisplayName(createDisplayName.value)
  if (dn) {
    createError.value = dn
    return
  }
  createBusy.value = true
  try {
    await adminApi.createUser({
      code: createLoginName.value.trim().toLowerCase(),
      password: createPassword.value.trim(),
      displayName: createDisplayName.value.trim() || null,
      status: '1',
    })
    await router.replace({ name: 'AdminUsers' })
  } catch (e) {
    createError.value = e instanceof ApiException ? e.message : '创建失败'
  } finally {
    createBusy.value = false
  }
}

function goList(): void {
  void router.push({ name: 'AdminUsers' })
}
</script>

<template>
  <div class="admin-users-root">
    <header class="page-head">
      <div>
        <p class="eyebrow">管理端 · 用户</p>
        <h1 class="headline">新增用户</h1>
        <p class="sub">与列表分页；创建成功后返回用户列表。</p>
      </div>
      <button type="button" class="btn-ghost-sm" @click="goList">返回列表</button>
    </header>

    <section class="panel-card form-panel">
      <p class="hint">
        提交字段 <code>code</code>、<code>password</code>、<code>status: &quot;1&quot;</code>；密码至少 8 位；重复登录名返回
        409。
      </p>
      <div class="form-row">
        <label class="lbl" for="adm-code">登录名</label>
        <input id="adm-code" v-model="createLoginName" class="inp" autocomplete="off" />
      </div>
      <div class="form-row">
        <label class="lbl" for="adm-pw">密码</label>
        <input
          id="adm-pw"
          v-model="createPassword"
          class="inp"
          type="password"
          autocomplete="new-password"
        />
      </div>
      <div class="form-row">
        <label class="lbl" for="adm-name">显示名</label>
        <input id="adm-name" v-model="createDisplayName" class="inp" autocomplete="off" />
      </div>
      <p v-if="createError" class="err" style="margin: 0.5rem 0">{{ createError }}</p>
      <div class="form-actions">
        <button type="button" class="btn-red" :disabled="createBusy" @click="onCreate">
          {{ createBusy ? '提交中…' : '保存' }}
        </button>
        <button type="button" class="btn-outline" :disabled="createBusy" @click="goList">取消</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hint code {
  font-size: 0.85em;
  padding: 0.08rem 0.3rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--dash-border);
}
</style>
