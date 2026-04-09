<script setup lang="ts">
/**
 * 用户编辑：详情、展示名 PATCH、角色 PUT（可清空）、重置密码 POST。
 * 角色多选含「孤儿」已分配 id 的展示逻辑。
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import { rolesApi } from '@/api/roles'
import { ApiException } from '@/types/auth'
import type { AdminUserRow } from '@/types/admin'
import type { AdminRoleOption } from '@/types/roles'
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
const roleOptions = ref<AdminRoleOption[]>([])
const roleOptionsError = ref<string | null>(null)
const selectedRoleIds = ref<number[]>([])
const newPassword = ref('')
const newPassword2 = ref('')

const busyName = ref(false)
const busyRoles = ref(false)
const busyPw = ref(false)
const msgName = ref('')
const msgRoles = ref('')
const msgPw = ref('')

/** 已分配但不在「正常角色」选项里的 id（如已逻辑删除），仍可取消勾选以移除 */
const orphanRoleChoices = computed(() => {
  const r = row.value
  if (!r?.roleIds?.length) return [] as { id: number; label: string }[]
  const optIds = new Set(roleOptions.value.map((o) => o.id))
  return r.roleIds
    .map((id, i) => ({
      id,
      label: (r.roleNames?.[i] ?? `ID ${id}`) + '（已不在可选列表）',
    }))
    .filter((x) => !optIds.has(x.id))
})

const roleDropdownOpen = ref(false)
const roleDropdownRoot = ref<HTMLElement | null>(null)

const roleTriggerSummary = computed(() => {
  if (selectedRoleIds.value.length === 0) return '点击选择角色…'
  const parts: string[] = []
  for (const id of selectedRoleIds.value) {
    const o = roleOptions.value.find((x) => x.id === id)
    if (o) {
      parts.push(o.name)
      continue
    }
    const orphan = orphanRoleChoices.value.find((x) => x.id === id)
    parts.push(orphan ? orphan.label.replace('（已不在可选列表）', '') : `#${id}`)
  }
  const s = parts.join('、')
  return s.length > 44 ? `${s.slice(0, 42)}…` : s
})

function toggleRoleDropdown(): void {
  roleDropdownOpen.value = !roleDropdownOpen.value
}

function setRoleChecked(id: number, checked: boolean): void {
  if (checked) {
    if (!selectedRoleIds.value.includes(id)) {
      selectedRoleIds.value = [...selectedRoleIds.value, id]
    }
  } else {
    selectedRoleIds.value = selectedRoleIds.value.filter((x) => x !== id)
  }
}

function onRoleCheckboxChange(id: number, e: Event): void {
  const t = e.target as HTMLInputElement
  setRoleChecked(id, t.checked)
}

function onRoleDropdownDocClick(e: MouseEvent): void {
  const root = roleDropdownRoot.value
  if (!root || !roleDropdownOpen.value) return
  if (!root.contains(e.target as Node)) {
    roleDropdownOpen.value = false
  }
}

async function load(): Promise<void> {
  if (!Number.isFinite(userId.value)) {
    loadError.value = '无效的用户 ID'
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = null
  roleOptionsError.value = null
  try {
    const [u, opts] = await Promise.all([
      adminApi.getUser(userId.value),
      rolesApi.listSelectOptions().catch((e) => {
        roleOptionsError.value = e instanceof ApiException ? e.message : '角色列表加载失败'
        return [] as AdminRoleOption[]
      }),
    ])
    row.value = u
    editName.value = u.name ?? ''
    roleOptions.value = opts
    selectedRoleIds.value = [...(u.roleIds ?? [])]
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
  const roleIds = [...selectedRoleIds.value]
  busyRoles.value = true
  try {
    const ids = await adminApi.putUserRoles(userId.value, roleIds)
    selectedRoleIds.value = [...ids]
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

// 路由 id 变化时重载详情（浏览器前进后退）
watch(
  () => props.id,
  () => {
    void load()
  },
)

onMounted(() => {
  void load()
  // 点击外部关闭角色下拉，需在捕获/冒泡上与按钮 click.stop 配合
  document.addEventListener('click', onRoleDropdownDocClick)
})

onUnmounted(() => {
  document.removeEventListener('click', onRoleDropdownDocClick)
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
        <p class="hint" style="margin-top: 0">点击输入框展开列表，勾选角色；全部不选并保存表示清空角色。</p>
        <p v-if="roleOptionsError" class="err" style="margin: 0 0 0.5rem">{{ roleOptionsError }}</p>
        <div class="form-row" style="max-width: 100%; grid-template-columns: 80px 1fr 120px; align-items: start">
          <span class="lbl" style="padding-top: 0.5rem">选择</span>
          <div ref="roleDropdownRoot" class="role-dropdown">
            <button
              id="edit-roles-trigger"
              type="button"
              class="inp role-dropdown-trigger"
              :class="{ 'is-open': roleDropdownOpen }"
              aria-haspopup="listbox"
              :aria-expanded="roleDropdownOpen"
              @click.stop="toggleRoleDropdown"
            >
              <span class="role-dropdown-trigger-text">{{ roleTriggerSummary }}</span>
              <span class="role-dropdown-chevron" aria-hidden="true" />
            </button>
            <div
              v-show="roleDropdownOpen"
              class="role-dropdown-panel"
              role="listbox"
              aria-multiselectable="true"
              @click.stop
            >
              <label
                v-for="o in orphanRoleChoices"
                :key="'orphan-' + o.id"
                class="role-dropdown-row"
              >
                <input
                  type="checkbox"
                  :checked="selectedRoleIds.includes(o.id)"
                  @change="onRoleCheckboxChange(o.id, $event)"
                />
                <span>{{ o.label }}</span>
              </label>
              <label v-for="opt in roleOptions" :key="opt.id" class="role-dropdown-row">
                <input
                  type="checkbox"
                  :checked="selectedRoleIds.includes(opt.id)"
                  @change="onRoleCheckboxChange(opt.id, $event)"
                />
                <span>{{ opt.name }}（{{ opt.code }}）</span>
              </label>
              <p v-if="!roleOptions.length && !orphanRoleChoices.length" class="role-dropdown-empty muted">
                暂无可选角色
              </p>
            </div>
          </div>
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
