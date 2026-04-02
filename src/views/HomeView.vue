<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const { user } = storeToRefs(auth)
const router = useRouter()

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return '上午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const displayLabel = computed(() => user.value?.displayName || user.value?.loginName || '用户')

const initials = computed(() => {
  const n = displayLabel.value
  return n.slice(0, 2).toUpperCase()
})

async function onLogout(): Promise<void> {
  await auth.logout()
  await router.replace({ name: 'Login' })
}
</script>

<template>
  <div class="app">
    <div class="bg-grid" aria-hidden="true" />

    <aside class="sidebar">
      <div class="brand">
        <span class="brand-mark" />
        <span class="brand-text">平台</span>
      </div>

      <nav class="nav" aria-label="主导航">
        <span class="nav-item active">
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-8.5Z" />
          </svg>
          工作台
        </span>
        <span class="nav-item disabled">
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <path d="M9 9h6M9 13h6M9 17h4" />
          </svg>
          业务模块
          <span class="soon">待接入</span>
        </span>
      </nav>

      <div class="side-foot">
        <div class="user-chip">
          <div class="avatar" :title="displayLabel">{{ initials }}</div>
          <div class="user-meta">
            <span class="user-name">{{ displayLabel }}</span>
            <span class="user-id">ID {{ user?.userId ?? '—' }}</span>
          </div>
        </div>
        <button type="button" class="btn-out" @click="onLogout">
          <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="M16 17l5-5-5-5M21 12H9" />
          </svg>
          退出登录
        </button>
      </div>
    </aside>

    <main class="main">
      <header class="top">
        <div>
          <p class="eyebrow">{{ greeting }}</p>
          <h1 class="headline">{{ displayLabel }}</h1>
        </div>
        <div class="pill">会话已建立</div>
      </header>

      <section class="bento" aria-label="账户信息">
        <article class="tile tile-wide">
          <div class="tile-icon amber">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="8" r="4" />
              <path d="M6 20v-1a6 6 0 0 1 12 0v1" />
            </svg>
          </div>
          <div class="tile-body">
            <h2 class="tile-title">账户概览</h2>
            <p class="tile-desc">当前登录身份与显示信息</p>
          </div>
        </article>

        <article class="tile">
          <span class="k">登录名</span>
          <p class="v mono">{{ user?.loginName ?? '—' }}</p>
          <span class="hint">服务端存储为小写</span>
        </article>

        <article class="tile">
          <span class="k">显示名</span>
          <p class="v">{{ user?.displayName ?? '未设置' }}</p>
        </article>

        <article class="tile">
          <span class="k">用户 ID</span>
          <p class="v mono">{{ user?.userId ?? '—' }}</p>
        </article>
      </section>

      <p class="footnote">
        后端暂无更多业务 REST；在 <code>/api/**</code> 扩展接口后，可在此接入菜单与页面。
      </p>
    </main>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 260px 1fr;
  background: var(--dash-bg);
  color: var(--dash-text);
  position: relative;
}

@media (max-width: 840px) {
  .app {
    grid-template-columns: 1fr;
  }
  .sidebar {
    border-right: none;
    border-bottom: 1px solid var(--dash-border);
  }
}

.bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(ellipse 80% 60% at 50% 0%, black 20%, transparent 75%);
}

.sidebar {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  padding: 1.5rem 1.25rem;
  background: rgba(16, 16, 24, 0.85);
  backdrop-filter: blur(16px);
  border-right: 1px solid var(--dash-border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 2rem;
  padding: 0 0.35rem;
}

.brand-mark {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--dash-accent) 0%, #8b6914 100%);
  box-shadow: 0 8px 28px rgba(228, 184, 106, 0.2);
  position: relative;
}

.brand-mark::after {
  content: '';
  position: absolute;
  inset: 8px;
  border: 2px solid rgba(8, 8, 13, 0.4);
  border-radius: 5px;
  transform: rotate(45deg);
}

.brand-text {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 1.15rem;
  letter-spacing: -0.02em;
}

.nav {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  flex: 1;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.65rem 0.85rem;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--dash-muted);
  transition:
    background 0.15s,
    color 0.15s;
}

.nav-item.active {
  color: var(--dash-text);
  background: rgba(228, 184, 106, 0.1);
  box-shadow: 0 0 0 1px rgba(228, 184, 106, 0.15) inset;
}

.nav-item.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ico {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  opacity: 0.85;
}

.soon {
  margin-left: auto;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--dash-accent);
  opacity: 0.9;
}

.side-foot {
  margin-top: 1.5rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--dash-border);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.user-chip {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.5rem 0.35rem;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: 0.75rem;
  font-weight: 800;
  color: #1a1206;
  background: linear-gradient(145deg, var(--dash-accent) 0%, #c99840 100%);
  flex-shrink: 0;
}

.user-meta {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}

.user-name {
  font-weight: 600;
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-id {
  font-size: 0.75rem;
  color: var(--dash-muted);
}

.btn-out {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.65rem 1rem;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--dash-muted);
  background: transparent;
  border: 1px solid var(--dash-border);
  border-radius: 10px;
  cursor: pointer;
  transition:
    color 0.15s,
    border-color 0.15s,
    background 0.15s;
}

.btn-out:hover {
  color: var(--dash-text);
  border-color: rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.03);
}

.ico-sm {
  width: 1rem;
  height: 1rem;
}

.main {
  position: relative;
  z-index: 1;
  padding: clamp(1.5rem, 4vw, 2.75rem) clamp(1.25rem, 4vw, 3rem);
  max-width: 960px;
}

.top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2rem;
}

.eyebrow {
  margin: 0 0 0.25rem;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--dash-accent);
}

.headline {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.85rem, 4vw, 2.5rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.pill {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.4rem 0.85rem;
  border-radius: 999px;
  color: #7dffc4;
  background: rgba(82, 196, 140, 0.12);
  border: 1px solid rgba(125, 255, 196, 0.2);
}

.bento {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

@media (min-width: 720px) {
  .bento {
    grid-template-columns: repeat(3, 1fr);
  }
  .tile-wide {
    grid-column: span 3;
  }
}

@media (max-width: 719px) {
  .tile-wide {
    grid-column: span 2;
  }
}

.tile {
  padding: 1.25rem 1.35rem;
  border-radius: 16px;
  background: var(--dash-panel);
  border: 1px solid var(--dash-border);
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.25);
}

.tile-wide {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  background: linear-gradient(135deg, rgba(228, 184, 106, 0.08) 0%, var(--dash-panel) 45%);
  border-color: rgba(228, 184, 106, 0.12);
}

.tile-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tile-icon svg {
  width: 26px;
  height: 26px;
}

.tile-icon.amber {
  color: #1a1206;
  background: linear-gradient(145deg, var(--dash-accent) 0%, #c99840 100%);
  box-shadow: 0 10px 30px rgba(228, 184, 106, 0.2);
}

.tile-body {
  min-width: 0;
}

.tile-title {
  margin: 0 0 0.25rem;
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 700;
}

.tile-desc {
  margin: 0;
  font-size: 0.875rem;
  color: var(--dash-muted);
}

.k {
  display: block;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--dash-muted);
  margin-bottom: 0.5rem;
}

.v {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
  word-break: break-all;
}

.v.mono {
  font-family: ui-monospace, 'Cascadia Code', 'SF Mono', Menlo, monospace;
  font-size: 1rem;
}

.hint {
  display: block;
  margin-top: 0.5rem;
  font-size: 0.75rem;
  color: var(--dash-muted);
  opacity: 0.85;
}

.footnote {
  margin: 2rem 0 0;
  font-size: 0.8rem;
  line-height: 1.6;
  color: var(--dash-muted);
}

.footnote code {
  font-size: 0.78em;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--dash-border);
}
</style>
