<script setup lang="ts">
/**
 * 递归渲染可见菜单树：有 path 则 RouterLink，否则纯文案父节点。
 */
import { RouterLink } from 'vue-router'
import type { MenuVisibleNode } from '@/types/permissions'
import { menuToRoute } from '@/utils/menuRoutes'
import { menuSidebarIconKind } from '@/utils/menuSidebarIcon'
import MenuBranch from '@/components/MenuBranch.vue'

defineProps<{
  nodes: MenuVisibleNode[]
  depth?: number
}>()
</script>

<template>
  <ul class="menu-branch" :class="{ root: (depth ?? 0) === 0 }">
    <li v-for="n in nodes" :key="n.id" class="menu-li">
      <RouterLink
        v-if="menuToRoute(n)"
        class="nav-item menu-link"
        :to="menuToRoute(n)!"
        :style="{ paddingLeft: `${0.85 + (depth ?? 0) * 0.65}rem` }"
      >
        <span v-if="menuSidebarIconKind(n.icon) === 'img'" class="menu-ico menu-ico-img-wrap">
          <img :src="(n.icon ?? '').trim()" alt="" class="menu-ico-img" />
        </span>
        <svg
          v-else
          class="ico menu-ico-default"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          aria-hidden="true"
        >
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M9 9h6M9 13h6M9 17h4" />
        </svg>
        <span class="menu-text">{{ n.name }}</span>
      </RouterLink>
      <span
        v-else
        class="nav-item menu-label"
        :style="{ paddingLeft: `${0.85 + (depth ?? 0) * 0.65}rem` }"
      >
        <span v-if="menuSidebarIconKind(n.icon) === 'img'" class="menu-ico menu-ico-img-wrap">
          <img :src="(n.icon ?? '').trim()" alt="" class="menu-ico-img" />
        </span>
        <svg
          v-else
          class="ico menu-ico-default"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          aria-hidden="true"
        >
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M9 9h6M9 13h6M9 17h4" />
        </svg>
        <span class="menu-text">{{ n.name }}</span>
      </span>
      <MenuBranch v-if="(n.children?.length ?? 0) > 0" :nodes="n.children ?? []" :depth="(depth ?? 0) + 1" />
    </li>
  </ul>
</template>

<style scoped>
.menu-branch {
  list-style: none;
  margin: 0;
  padding: 0;
}

.menu-branch.root {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.menu-li {
  margin: 0;
}

a.menu-link {
  text-decoration: none;
}

.menu-link,
.menu-label {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.65rem 0.85rem;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--dash-muted);
}

.menu-text {
  min-width: 0;
}

.menu-ico-img-wrap {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.menu-ico-default {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  opacity: 0.85;
}

.menu-ico-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 0.85;
  border-radius: 2px;
}

.menu-label {
  opacity: 0.75;
  cursor: default;
}

a.menu-link.router-link-active {
  color: var(--dash-text);
  background: rgba(228, 184, 106, 0.1);
  box-shadow: 0 0 0 1px rgba(228, 184, 106, 0.15) inset;
}

a.menu-link:hover {
  color: var(--dash-text);
}
</style>
