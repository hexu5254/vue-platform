<script setup lang="ts">
/**
 * 登录页：校验 loginName/password，调用 auth.login，成功后按安全 redirect 进站。
 * 支持注册成功回跳提示与 loginName 预填（query）。
 */
import { computed, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { validateLoginName, validatePassword } from '@/utils/loginValidation'
import { safeInternalPath } from '@/utils/redirect'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({
  loginName: '',
  password: '',
})

const submitting = ref(false)
const formError = ref('')

/** 注册页 redirect 带 registered=1 时展示成功条 */
const registeredHint = computed(() => route.query.registered === '1')

watch(
  () => route.query.loginName,
  (q) => {
    if (typeof q === 'string' && q && !form.loginName) {
      form.loginName = q
    }
  },
  { immediate: true },
)

const fieldErrors = computed(() => ({
  loginName: validateLoginName(form.loginName),
  password: validatePassword(form.password),
}))

const canSubmit = computed(
  () =>
    !submitting.value &&
    !fieldErrors.value.loginName &&
    !fieldErrors.value.password,
)

async function onSubmit(): Promise<void> {
  formError.value = ''
  const l = validateLoginName(form.loginName)
  const p = validatePassword(form.password)
  if (l || p) {
    formError.value = l ?? p ?? ''
    return
  }
  submitting.value = true
  try {
    // 登录成功由后端 Set-Cookie；store 内已写入 user
    await auth.login({
      loginName: form.loginName.trim(),
      password: form.password.trim(),
    })
    const raw = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    const redirect = safeInternalPath(raw) ?? '/'
    await router.replace(redirect)
  } catch (e) {
    formError.value = auth.apiErrorMessage(e)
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
        <p class="eyebrow">企业工作台</p>
        <h2 class="hero-title">平台</h2>
        <p class="hero-lead">
          登录名与库表 <code class="inline-code">sm_user.code</code> 对应、大小写不敏感；服务端
          Session 存 IUser（默认属性名 <code class="inline-code">user</code>），前端只依赖 Cookie 与接口 JSON。
        </p>
        <ul class="hero-list">
          <li>HttpOnly · SameSite=Lax</li>
          <li>登录后轮换会话，降低会话固定风险</li>
        </ul>
      </aside>

      <div class="panel">
        <div class="card">
          <header class="card-head">
            <h1 class="title">欢迎回来</h1>
            <p class="subtitle">登录以继续</p>
          </header>

          <p v-if="registeredHint" class="banner ok">注册成功，请登录。</p>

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
              <span class="label">密码</span>
              <input
                v-model="form.password"
                class="input"
                type="password"
                autocomplete="current-password"
                placeholder="••••••••"
              />
              <span v-if="fieldErrors.password" class="err">{{ fieldErrors.password }}</span>
            </label>

            <p v-if="formError" class="banner err">{{ formError }}</p>

            <button class="submit" type="submit" :disabled="!canSubmit">
              <span v-if="submitting" class="spinner" aria-hidden="true" />
              {{ submitting ? '验证中…' : '登录' }}
            </button>

            <p class="foot">
              <RouterLink class="alink" :to="{ name: 'Register' }">创建新账号</RouterLink>
            </p>
          </form>
        </div>
        <p class="legal">受保护连接 · JSESSIONID</p>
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
  background: radial-gradient(circle, #3d2a6d 0%, transparent 70%);
  top: -12%;
  left: -8%;
  animation-delay: 0s;
}

.o2 {
  width: min(55vw, 500px);
  height: min(55vw, 500px);
  background: radial-gradient(circle, #1a3d4a 0%, transparent 68%);
  bottom: -18%;
  right: -10%;
  animation-delay: -6s;
}

.o3 {
  width: min(40vw, 360px);
  height: min(40vw, 360px);
  background: radial-gradient(circle, rgba(228, 184, 106, 0.45) 0%, transparent 65%);
  top: 38%;
  left: 42%;
  animation-delay: -12s;
}

@keyframes float {
  0%,
  100% {
    transform: translate(0, 0) scale(1);
  }
  33% {
    transform: translate(2%, 3%) scale(1.04);
  }
  66% {
    transform: translate(-2%, 1%) scale(0.98);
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
    grid-template-columns: 1fr minmax(320px, 400px);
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
  align-items: stretch;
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
  margin-bottom: 1.5rem;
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

.banner {
  margin: 0 0 1rem;
  padding: 0.65rem 0.85rem;
  border-radius: 10px;
  font-size: 0.875rem;
  line-height: 1.4;
}

.banner.ok {
  color: var(--auth-success-text);
  background: var(--auth-success-bg);
  border: 1px solid rgba(125, 255, 196, 0.2);
}

.banner.err {
  color: var(--auth-error);
  background: rgba(255, 139, 139, 0.08);
  border: 1px solid rgba(255, 139, 139, 0.2);
}

.form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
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

.submit {
  margin-top: 0.25rem;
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
  transform: none;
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
  transition: color 0.15s;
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
