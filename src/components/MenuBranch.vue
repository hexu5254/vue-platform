<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { MenuVisibleNode } from '@/types/permissions'
import { menuToRoute } from '@/utils/menuRoutes'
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
        {{ n.name }}
      </RouterLink>
      <span
        v-else
        class="nav-item menu-label"
        :style="{ paddingLeft: `${0.85 + (depth ?? 0) * 0.65}rem` }"
      >
        {{ n.name }}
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
  gap: 0.15rem;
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
  gap: 0.5rem;
  padding: 0.45rem 0.85rem;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--dash-muted);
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
