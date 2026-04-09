<script setup lang="ts">
/** 登录后首页：展示 UserSessionDto 摘要与产品说明脚注 */
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const { user } = storeToRefs(auth)

// 按本地时间简单分段问候（纯展示）
const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return '上午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const displayLabel = computed(() => user.value?.displayName || user.value?.loginName || '用户')
</script>

<template>
  <div class="dashboard">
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
      侧栏「业务菜单」来自 <code>GET /api/permissions/menus/visible</code>。管理端
      <code>/api/admin/users</code>、<code>/api/admin/roles</code> 等需平台管理员。
    </p>
  </div>
</template>

<style scoped>
.dashboard {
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
