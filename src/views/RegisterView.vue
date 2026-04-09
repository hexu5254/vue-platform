<script setup lang="ts">
/**
 * 注册页：201 不建会话，成功后跳转登录并带上小写 loginName；409 展示后端文案。
 */
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ApiException } from '@/types/auth'
import {
  validateDisplayName,
  validateLoginName,
  validatePassword,
} from '@/utils/loginValidation'

const auth = useAuthStore()
const router = useRouter()

const form = reactive({
  loginName: '',
  displayName: '',
  password: '',
  passwordConfirm: '',
})

const submitting = ref(false)
const formError = ref('')

const fieldErrors = computed(() => {
  const d = validateDisplayName(form.displayName)
  return {
    loginName: validateLoginName(form.loginName),
    displayName: d,
    password: validatePassword(form.password),
    passwordConfirm:
      form.password.trim() !== form.passwordConfirm.trim()
        ? '两次输入的密码不一致'
        : null,
  }
})

const canSubmit = computed(() => {
  const fe = fieldErrors.value
  return (
    !submitting.value &&
    !fe.loginName &&
    !fe.displayName &&
    !fe.password &&
    !fe.passwordConfirm
  )
})

async function onSubmit(): Promise<void> {
  formError.value = ''
  const fe = fieldErrors.value
  if (fe.loginName || fe.displayName || fe.password || fe.passwordConfirm) {
    formError.value =
      fe.loginName ?? fe.displayName ?? fe.password ?? fe.passwordConfirm ?? ''
    return
  }
  submitting.value = true
  try {
    const displayTrim = form.displayName.trim()
    // dto 仅用于回显 loginName；不写入「已登录」状态
    const dto = await auth.register({
      loginName: form.loginName.trim(),
      password: form.password.trim(),
      ...(displayTrim ? { displayName: displayTrim } : {}),
    })
    await router.replace({
      name: 'Login',
      query: { registered: '1', loginName: dto.loginName },
    })
  } catch (e) {
    if (e instanceof ApiException && e.body.code === 'USERNAME_TAKEN') {
      formError.value = e.message
    } else {
      formError.value = auth.apiErrorMessage(e)
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="auth">
    <div class="aurora" aria-hidden="true">
      <div class="orb o1" />
      <div class="orb o2" />
      <div class="orb o3" />
      <div class="grain" />
    </div>

    <div class="split">
      <aside class="hero">
        <div class="mark-wrap">
          <span class="mark" />
        </div>
        <p class="eyebrow">新成员</p>
        <h2 class="hero-title">加入平台</h2>
        <p class="hero-lead">
          写入 <code class="inline-code">sm_user</code> / 员工档案；<strong>201 成功也不建会话</strong>，须再调登录接口。
          密码服务端 BCrypt 存储；登录名校验与 <code class="inline-code">sm_user.code</code> 一致。
        </p>
        <ul class="hero-list">
          <li>409 USERNAME_TAKEN</li>
          <li>失败次数与锁定由后端统一文案</li>
        </ul>
      </aside>

      <div class="panel">
        <div class="card">
          <header class="card-head">
            <h1 class="title">创建账号</h1>
            <p class="subtitle">填写信息以注册</p>
          </header>

          <form class="form" @submit.prevent="onSubmit">
            <label class="field">
              <span class="label">登录名</span>
              <input
                v-model="form.loginName"
                class="input"
                type="text"
                autocomplete="username"
                placeholder="your.name"
              />
              <span v-if="fieldErrors.loginName" class="err">{{ fieldErrors.loginName }}</span>
            </label>
            <label class="field">
              <span class="label">显示名（可选）</span>
              <input
                v-model="form.displayName"
                class="input"
                type="text"
                autocomplete="name"
                placeholder="如何在系统中展示"
              />
              <span v-if="fieldErrors.displayName" class="err">{{ fieldErrors.displayName }}</span>
            </label>
            <label class="field">
              <span class="label">密码</span>
              <input
                v-model="form.password"
                class="input"
                type="password"
                autocomplete="new-password"
                placeholder="••••••••"
              />
              <span v-if="fieldErrors.password" class="err">{{ fieldErrors.password }}</span>
            </label>
            <label class="field">
              <span class="label">确认密码</span>
              <input
                v-model="form.passwordConfirm"
                class="input"
                type="password"
                autocomplete="new-password"
                placeholder="再次输入"
              />
              <span v-if="fieldErrors.passwordConfirm" class="err">{{ fieldErrors.passwordConfirm }}</span>
            </label>

            <p v-if="formError" class="banner err">{{ formError }}</p>

            <button class="submit" type="submit" :disabled="!canSubmit">
              <span v-if="submitting" class="spinner" aria-hidden="true" />
              {{ submitting ? '提交中…' : '注册' }}
            </button>

            <p class="foot">
              <RouterLink class="alink" :to="{ name: 'Login' }">返回登录</RouterLink>
            </p>
          </form>
        </div>
        <p class="legal">注册成功后将跳转登录</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth {
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  background: var(--auth-void);
  color: var(--auth-text);
}

.aurora {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.55;
  animation: float 18s ease-in-out infinite;
}

.o1 {
  width: min(48vw, 420px);
  height: min(48vw, 420px);
  background: radial-gradient(circle, #2a4d6d 0%, transparent 70%);
  top: -12%;
  right: -8%;
  animation-delay: -4s;
}

.o2 {
  width: min(55vw, 500px);
  height: min(55vw, 500px);
  background: radial-gradient(circle, #3d2a5c 0%, transparent 68%);
  bottom: -18%;
  left: -10%;
  animation-delay: -9s;
}

.o3 {
  width: min(40vw, 360px);
  height: min(40vw, 360px);
  background: radial-gradient(circle, rgba(228, 184, 106, 0.4) 0%, transparent 65%);
  top: 35%;
  left: 35%;
  animation-delay: -14s;
}

@keyframes float {
  0%,
  100% {
    transform: translate(0, 0) scale(1);
  }
  33% {
    transform: translate(-2%, 2%) scale(1.04);
  }
  66% {
    transform: translate(2%, -1%) scale(0.98);
  }
}

.grain {
  position: absolute;
  inset: 0;
  opacity: 0.04;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

.split {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  display: grid;
  align-items: center;
  gap: clamp(2rem, 5vw, 4rem);
  padding: clamp(1.5rem, 4vw, 3rem);
  max-width: 1120px;
  margin: 0 auto;
}

@media (min-width: 900px) {
  .split {
    grid-template-columns: 1fr minmax(340px, 420px);
  }
}

.hero {
  padding: 0.5rem 0;
}

.mark-wrap {
  margin-bottom: 1.5rem;
}

.mark {
  display: inline-block;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: linear-gradient(135deg, var(--auth-accent) 0%, #8b6914 100%);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.12) inset,
    0 12px 40px var(--auth-glow);
  position: relative;
}

.mark::after {
  content: '';
  position: absolute;
  inset: 10px;
  border: 2px solid rgba(5, 5, 8, 0.35);
  border-radius: 8px;
  transform: rotate(45deg);
}

.eyebrow {
  margin: 0 0 0.35rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--auth-accent);
}

.hero-title {
  margin: 0 0 1rem;
  font-family: var(--font-display);
  font-size: clamp(2.5rem, 6vw, 3.75rem);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.03em;
}

.hero-lead {
  margin: 0 0 1.25rem;
  max-width: 28rem;
  color: var(--auth-muted);
  font-size: 1.05rem;
  line-height: 1.65;
}

.hero-lead strong {
  color: var(--auth-text);
}

.inline-code {
  font-family: ui-monospace, 'Cascadia Code', Menlo, monospace;
  font-size: 0.88em;
  padding: 0.12em 0.35em;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--auth-border);
  color: var(--auth-accent);
}

.hero-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}

.hero-list li {
  font-size: 0.8125rem;
  color: var(--auth-muted);
  padding: 0.35rem 0.75rem;
  border-radius: 999px;
  border: 1px solid var(--auth-border);
  background: rgba(255, 255, 255, 0.02);
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.card {
  background: var(--auth-surface);
  backdrop-filter: blur(28px);
  -webkit-backdrop-filter: blur(28px);
  border: 1px solid var(--auth-border);
  border-radius: 20px;
  padding: clamp(1.75rem, 4vw, 2.25rem);
  box-shadow:
    0 24px 80px rgba(0, 0, 0, 0.45),
    0 0 0 1px rgba(255, 255, 255, 0.04) inset;
}

.card-head {
  margin-bottom: 1.25rem;
}

.title {
  margin: 0 0 0.35rem;
  font-family: var(--font-display);
  font-size: 1.65rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.subtitle {
  margin: 0;
  font-size: 0.9rem;
  color: var(--auth-muted);
}

.form {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.label {
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--auth-muted);
}

.input {
  width: 100%;
  padding: 0.85rem 1rem;
  font: inherit;
  font-size: 1rem;
  color: var(--auth-text);
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid var(--auth-border);
  border-radius: 12px;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}

.input::placeholder {
  color: rgba(155, 149, 171, 0.55);
}

.input:hover {
  border-color: rgba(255, 255, 255, 0.14);
}

.input:focus {
  outline: none;
  border-color: rgba(228, 184, 106, 0.45);
  box-shadow: 0 0 0 3px var(--auth-glow);
}

.err {
  font-size: 0.75rem;
  color: var(--auth-error);
}

.banner.err {
  margin: 0.25rem 0 0;
  padding: 0.65rem 0.85rem;
  border-radius: 10px;
  font-size: 0.875rem;
  color: var(--auth-error);
  background: rgba(255, 139, 139, 0.08);
  border: 1px solid rgba(255, 139, 139, 0.2);
}

.submit {
  margin-top: 0.35rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.95rem 1.25rem;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #1a1206;
  background: linear-gradient(135deg, var(--auth-accent-hover) 0%, var(--auth-accent) 55%, #c99840 100%);
  border: none;
  border-radius: 12px;
  cursor: pointer;
  box-shadow:
    0 4px 24px var(--auth-glow),
    0 0 0 1px rgba(255, 255, 255, 0.15) inset;
  transition:
    transform 0.15s ease,
    filter 0.15s ease;
}

.submit:hover:not(:disabled) {
  filter: brightness(1.05);
  transform: translateY(-1px);
}

.submit:active:not(:disabled) {
  transform: translateY(0);
}

.submit:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.spinner {
  width: 1rem;
  height: 1rem;
  border: 2px solid rgba(26, 18, 6, 0.25);
  border-top-color: #1a1206;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.foot {
  margin: 0.25rem 0 0;
  text-align: center;
  font-size: 0.9rem;
}

.alink {
  color: var(--auth-accent);
  text-decoration: none;
  font-weight: 600;
}

.alink:hover {
  color: var(--auth-accent-hover);
}

.legal {
  margin: 0;
  text-align: center;
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(155, 149, 171, 0.45);
}

@media (max-width: 899px) {
  .hero {
    text-align: center;
  }
  .hero-lead {
    margin-left: auto;
    margin-right: auto;
  }
  .hero-list {
    justify-content: center;
  }
}
</style>
