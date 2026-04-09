<script setup lang="ts">
/** 非管理员访问 requiresAdmin 路由时被重定向至此 */
import { useRouter } from 'vue-router'

const router = useRouter()

function goHome(): void {
  void router.replace({ name: 'Home' })
}
</script>

<template>
  <div class="wrap">
    <div class="card">
      <p class="eyebrow">403</p>
      <h1 class="title">无权限访问</h1>
      <p class="desc">当前账号不是平台管理员，或无权访问该功能。</p>
      <button type="button" class="btn" @click="goHome">返回首页</button>
    </div>
  </div>
</template>

<style scoped>
.wrap {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 2rem;
  background: var(--dash-bg);
}

.card {
  max-width: 420px;
  padding: 2rem 2.25rem;
  border-radius: 20px;
  background: var(--dash-panel);
  border: 1px solid var(--dash-border);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
}

.eyebrow {
  margin: 0 0 0.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--dash-accent);
}

.title {
  margin: 0 0 0.75rem;
  font-family: var(--font-display);
  font-size: 1.65rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.desc {
  margin: 0 0 1.5rem;
  color: var(--dash-muted);
  line-height: 1.6;
}

.btn {
  font: inherit;
  font-weight: 600;
  padding: 0.65rem 1.25rem;
  border-radius: 10px;
  border: 1px solid var(--dash-border);
  background: rgba(255, 255, 255, 0.04);
  color: var(--dash-text);
  cursor: pointer;
}

.btn:hover {
  border-color: rgba(228, 184, 106, 0.35);
  color: var(--dash-accent);
}
</style>
