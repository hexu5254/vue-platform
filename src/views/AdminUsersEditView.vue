<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import { ApiException } from '@/types/auth'
import type { AdminUserRow } from '@/types/admin'
import { validateAdminCreatePassword, validateDisplayName } from '@/utils/loginValidation'

import '@/assets/admin-users.css'

const router = useRouter()
const props = defineProps<{ id: string }>()

const userId = computed(() => {
  const n = Number(props.id)
  return Number.isFinite(n) ? n : NaN
})

const loading = ref(true)
const loadError = ref<string | null>(null)
const row = ref<AdminUserRow | null>(null)

const editName = ref('')
const roleIdsText = ref('')
const newPassword = ref('')
const newPassword2 = ref('')

const busyName = ref(false)
const busyRoles = ref(false)
const busyPw = ref(false)
const msgName = ref('')
const msgRoles = ref('')
const msgPw = ref('')

async function load(): Promise<void> {
  if (!Number.isFinite(userId.value)) {
    loadError.value = '无效的用户 ID'
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = null
  try {
    const u = await adminApi.getUser(userId.value)
    row.value = u
    editName.value = u.name ?? ''
    roleIdsText.value = (u.roleIds ?? []).join(', ')
  } catch (e) {
    loadError.value = e instanceof ApiException ? e.message : '加载失败'
    row.value = null
  } finally {
    loading.value = false
  }
}

async function saveName(): Promise<void> {
  msgName.value = ''
  const dn = validateDisplayName(editName.value)
  if (dn) {
    msgName.value = dn
    return
  }
  busyName.value = true
  try {
    const u = await adminApi.updateUser(userId.value, { name: editName.value.trim() || null })
    row.value = u
    msgName.value = '已保存'
  } catch (e) {
    msgName.value = e instanceof ApiException ? e.message : '保存失败'
  } finally {
    busyName.value = false
  }
}

async function saveRoles(): Promise<void> {
  msgRoles.value = ''
  const parts = roleIdsText.value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const roleIds = parts.map((p) => Number(p)).filter((n) => Number.isFinite(n))
  if (parts.length > 0 && roleIds.length !== parts.length) {
    msgRoles.value = '角色 ID 须为数字'
    return
  }
  busyRoles.value = true
  try {
    const ids = await adminApi.putUserRoles(userId.value, roleIds)
    roleIdsText.value = ids.join(', ')
    await load()
    msgRoles.value = '已保存；业务页需重新拉取 op-codes'
  } catch (e) {
    msgRoles.value = e instanceof ApiException ? e.message : '保存失败'
  } finally {
    busyRoles.value = false
  }
}

async function savePassword(): Promise<void> {
  msgPw.value = ''
  if (newPassword.value !== newPassword2.value) {
    msgPw.value = '两次密码不一致'
    return
  }
  const pw = validateAdminCreatePassword(newPassword.value)
  if (pw) {
    msgPw.value = pw
    return
  }
  busyPw.value = true
  try {
    await adminApi.resetPassword(userId.value, newPassword.value.trim())
    newPassword.value = ''
    newPassword2.value = ''
    msgPw.value = '密码已重置'
  } catch (e) {
    msgPw.value = e instanceof ApiException ? e.message : '重置失败'
  } finally {
    busyPw.value = false
  }
}

function goList(): void {
  void router.push({ name: 'AdminUsers' })
}

watch(
  () => props.id,
  () => {
    void load()
  },
)

onMounted(() => {
  void load()
})
</script>

<template>
  <div class="admin-users-root">
    <header class="page-head">
      <div>
        <p class="eyebrow">管理端 · 用户</p>
        <h1 class="headline">修改用户</h1>
        <p class="sub">维护显示名、角色与登录密码；与新增页相同在主区域内切换。</p>
      </div>
      <button type="button" class="btn-ghost-sm" @click="goList">返回列表</button>
    </header>

    <p v-if="loadError" class="err" style="margin-bottom: 1rem">{{ loadError }}</p>
    <p v-else-if="loading" class="muted">加载中…</p>

    <section v-else-if="row" class="panel-card">
      <div class="edit-section">
        <p class="section-title">账号信息</p>
        <p class="muted" style="margin: 0; font-size: 0.9rem">
          ID <span class="mono">{{ row.id }}</span> · 登录账号
          <span class="mono">{{ row.code }}</span>
        </p>
      </div>

      <div class="edit-section">
        <p class="section-title">显示名</p>
        <div class="form-row" style="max-width: 100%; grid-template-columns: 80px 1fr 120px">
          <label class="lbl" for="edit-name">姓名</label>
          <input id="edit-name" v-model="editName" class="inp" autocomplete="off" />
          <button type="button" class="btn-outline" :disabled="busyName" @click="saveName">
            {{ busyName ? '保存中…' : '保存' }}
          </button>
        </div>
        <p
          v-if="msgName"
          class="inline-msg"
          :class="msgName === '已保存' ? 'ok' : 'bad'"
        >
          {{ msgName }}
        </p>
      </div>

      <div class="edit-section">
        <p class="section-title">角色</p>
        <p class="hint" style="margin-top: 0">角色 ID，英文逗号分隔；留空保存表示清空所有角色。</p>
        <div class="form-row" style="max-width: 100%; grid-template-columns: 80px 1fr 120px">
          <label class="lbl" for="edit-roles">ID 列表</label>
          <input id="edit-roles" v-model="roleIdsText" class="inp" autocomplete="off" />
          <button type="button" class="btn-outline" :disabled="busyRoles" @click="saveRoles">
            {{ busyRoles ? '保存中…' : '保存' }}
          </button>
        </div>
        <p v-if="row.roleNames?.length" class="muted" style="margin: 0.35rem 0 0; font-size: 0.82rem">
          当前：{{ row.roleNames.join('、') }}
        </p>
        <p
          v-if="msgRoles"
          class="inline-msg"
          :class="msgRoles.includes('已保存') ? 'ok' : 'bad'"
        >
          {{ msgRoles }}
        </p>
      </div>

      <div class="edit-section">
        <p class="section-title">重置密码</p>
        <div class="form-row">
          <label class="lbl" for="edit-pw1">新密码</label>
          <input id="edit-pw1" v-model="newPassword" class="inp" type="password" autocomplete="new-password" />
        </div>
        <div class="form-row">
          <label class="lbl" for="edit-pw2">确认</label>
          <input id="edit-pw2" v-model="newPassword2" class="inp" type="password" autocomplete="new-password" />
        </div>
        <div class="form-actions" style="margin-top: 0.5rem">
          <button type="button" class="btn-red" :disabled="busyPw" @click="savePassword">
            {{ busyPw ? '提交中…' : '重置密码' }}
          </button>
        </div>
        <p
          v-if="msgPw"
          class="inline-msg"
          :class="msgPw.includes('已') ? 'ok' : 'bad'"
        >
          {{ msgPw }}
        </p>
      </div>
    </section>
  </div>
</template>
