<script setup lang="ts">
/**
 * 已登录主壳：顶栏、侧栏（固定入口 + 动态可见菜单）、主区 RouterView。
 * 挂载时探测管理员身份并拉取可见菜单树。
 */
import { computed, onMounted } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import MenuBranch from '@/components/MenuBranch.vue'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import { useMenusStore } from '@/stores/menus'

const auth = useAuthStore()
const { user } = storeToRefs(auth)
const admin = useAdminStore()
const { isAdmin, probing: adminProbing } = storeToRefs(admin)
const menus = useMenusStore()
const { tree: visibleMenus, loading: menusLoading, loadError: menusError } = storeToRefs(menus)
const router = useRouter()
const route = useRoute()

onMounted(() => {
  // 与路由守卫 probe 互补：侧栏需在布局层即有 isAdmin / 菜单数据
  void admin.ensureProbed()
  void menus.loadVisible()
})

const displayLabel = computed(() => user.value?.displayName || user.value?.loginName || '用户')

async function onLogout(): Promise<void> {
  await auth.logout()
  await router.replace({ name: 'Login' })
}
</script>

<template>
  <div class="app">
    <div class="bg-grid" aria-hidden="true" />

    <header class="app-topbar">
      <div class="topbar-actions">
        <span class="topbar-user" :title="displayLabel">{{ displayLabel }}</span>
        <button type="button" class="btn-logout" @click="onLogout">
          <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="M16 17l5-5-5-5M21 12H9" />
          </svg>
          退出登录
        </button>
      </div>
    </header>

    <aside class="sidebar">
      <div class="brand">
        <span class="brand-mark" />
        <span class="brand-text">平台</span>
      </div>

      <nav class="nav" aria-label="主导航">
        <!-- 首页必须为「精确」激活，否则 /admin/users 也会匹配到 path `/` 的前缀 -->
        <RouterLink
          class="nav-item"
          :to="{ name: 'Home' }"
          active-class=""
          exact-active-class="active"
        >
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-8.5Z" />
          </svg>
          首页
        </RouterLink>
        <RouterLink
          v-if="isAdmin === true"
          class="nav-item"
          active-class=""
          exact-active-class=""
          :class="{ active: route.path.startsWith('/admin/users') }"
          :to="{ name: 'AdminUsers' }"
        >
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <path d="M9 9h6M9 13h6M9 17h4" />
          </svg>
          用户管理
        </RouterLink>
        <RouterLink
          v-if="isAdmin === true"
          class="nav-item"
          active-class=""
          exact-active-class=""
          :class="{ active: route.path.startsWith('/admin/menus') }"
          :to="{ name: 'AdminMenus' }"
        >
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M4 6h16M4 12h10M4 18h16" />
          </svg>
          菜单管理
        </RouterLink>
        <RouterLink
          v-if="isAdmin === true"
          class="nav-item"
          active-class=""
          exact-active-class=""
          :class="{ active: route.path.startsWith('/admin/roles') }"
          :to="{ name: 'AdminRoles' }"
        >
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
          角色授权
        </RouterLink>
        <span v-else-if="adminProbing" class="nav-item disabled">
          <span class="soon">校验权限…</span>
        </span>

        <span v-if="menusLoading" class="nav-hint">加载可见菜单…</span>
        <span v-else-if="menusError" class="nav-hint err">{{ menusError }}</span>
        <MenuBranch v-else-if="visibleMenus.length > 0" :nodes="visibleMenus" :depth="0" />
      </nav>
    </aside>

    <main class="main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 260px 1fr;
  grid-template-rows: auto 1fr;
  grid-template-areas:
    'topbar topbar'
    'sidebar main';
  background: var(--dash-bg);
  color: var(--dash-text);
  position: relative;
}

.app-topbar {
  grid-area: topbar;
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 52px;
  padding: 0 clamp(1rem, 3vw, 1.75rem);
  background: rgba(12, 12, 18, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--dash-border);
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  flex-shrink: 0;
}

.topbar-user {
  max-width: 12rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--dash-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.btn-logout {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.45rem 0.9rem;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--dash-muted);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--dash-border);
  border-radius: 8px;
  cursor: pointer;
  transition:
    color 0.15s,
    border-color 0.15s,
    background 0.15s;
}

.btn-logout:hover {
  color: var(--dash-text);
  border-color: rgba(228, 184, 106, 0.35);
  background: rgba(255, 255, 255, 0.06);
}

@media (max-width: 840px) {
  .app {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto 1fr;
    grid-template-areas:
      'topbar'
      'sidebar'
      'main';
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
  grid-area: sidebar;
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

a.nav-item {
  text-decoration: none;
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

.nav-hint {
  display: block;
  font-size: 0.78rem;
  color: var(--dash-muted);
  padding: 0 0.85rem 0.35rem;
}

.nav-hint.err {
  color: #ff8b8b;
}

.ico-sm {
  width: 1rem;
  height: 1rem;
}

.main {
  grid-area: main;
  position: relative;
  z-index: 1;
  min-width: 0;
  padding: clamp(1.5rem, 4vw, 2.75rem) clamp(1.25rem, 4vw, 3rem);
  max-width: 1280px;
}
</style>
