<script setup lang="ts">
/**
 * 菜单路径试页：/play 或 /play/尾段；尾段为纯数字时当作 menuId 拉 op-codes（safe 模式）。
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useMenuOpCodes } from '@/composables/useMenuOpCodes'
import { canOp } from '@/utils/permissions'

const route = useRoute()

/** Vue Router 4：pathMatch 可能为 string 或 string[] */
const pathTail = computed(() => {
  const raw = route.params.pathMatch
  if (raw == null) return ''
  if (Array.isArray(raw)) return raw.filter(Boolean).join('/')
  return String(raw)
})

/** 仅当整段为纯数字时视为菜单 ID，用于拉取操作码 */
const menuIdFromPath = computed(() => {
  const s = pathTail.value.trim()
  if (s === '' || !/^\d+$/.test(s)) return undefined
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
})

const {
  opCodes,
  loading: opLoading,
  loadError,
  menuNotFound,
  forbidden: opCodesForbidden,
  reload: reloadOpCodes,
} = useMenuOpCodes(() => menuIdFromPath.value, {
  safe: true,
  clientType: '1',
})

const canAdd = computed(() => canOp(opCodes.value, 'ADD'))
const canEdit = computed(() => canOp(opCodes.value, 'EDIT'))
const canDelete = computed(() => canOp(opCodes.value, 'DELETE'))
</script>

<template>
  <div class="playground">
    <header class="top">
      <div>
        <p class="eyebrow">菜单试页</p>
        <h1 class="headline">默认路由预览</h1>
      </div>
      <div class="pill">/play …</div>
    </header>

    <section class="panel" aria-label="路径说明">
      <h2 class="panel-title">当前地址</h2>
      <p class="mono path-line">{{ route.fullPath }}</p>
      <p v-if="pathTail === ''" class="hint">
        在「菜单管理」里把路径填成 <code>/play</code> 或 <code>/play/任意片段</code>；若片段为<strong>纯数字</strong>（与某条菜单 id
        一致），下方会按该菜单拉取操作码。
      </p>
      <p v-else-if="menuIdFromPath != null" class="hint">
        路径尾段 <code>{{ pathTail }}</code> 已解析为菜单 ID，将请求操作码接口。
      </p>
      <p v-else class="hint">
        路径尾段 <code>{{ pathTail }}</code> 为自定义片段，仅作页面占位；要测操作码请使用 <code>/play/菜单数字id</code>。
      </p>
    </section>

    <section v-if="menuIdFromPath != null" class="panel perm-demo" aria-label="操作码示例">
      <div class="perm-head">
        <h2 class="panel-title">菜单操作码（试页）</h2>
        <button type="button" class="btn-refresh" :disabled="opLoading" @click="reloadOpCodes">
          {{ opLoading ? '加载中…' : '刷新操作码' }}
        </button>
      </div>
      <p class="perm-meta">
        菜单 ID：<strong>{{ menuIdFromPath }}</strong>；后端返回的码：
        <code v-if="!opLoading && !menuNotFound">{{ opCodes.join(', ') || '（空）' }}</code>
        <span v-else-if="opLoading" class="hint-inline">加载中…</span>
        <span v-else class="err-inline">{{ loadError }}</span>
      </p>
      <p v-if="menuNotFound" class="err-inline">单菜单接口 404：菜单未配置或 id 错误。</p>
      <p v-if="opCodesForbidden" class="err-inline">安全模式：当前用户对该菜单不可见（403）。</p>
      <div class="perm-actions">
        <button v-if="canAdd" type="button" class="pill-btn">示例：新增（ADD）</button>
        <button v-if="canEdit" type="button" class="pill-btn">示例：编辑（EDIT）</button>
        <button v-if="canDelete" type="button" class="pill-btn danger">示例：删除（DELETE）</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.playground {
  max-width: 720px;
}

.top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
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
  font-size: clamp(1.5rem, 3.5vw, 2rem);
  font-weight: 800;
  letter-spacing: -0.03em;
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

.panel {
  margin-bottom: 1rem;
  padding: 1.25rem 1.35rem;
  border-radius: 16px;
  background: var(--dash-panel);
  border: 1px solid var(--dash-border);
}

.panel-title {
  margin: 0 0 0.65rem;
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 700;
}

.path-line {
  margin: 0 0 0.75rem;
  font-size: 0.95rem;
  word-break: break-all;
}

.mono {
  font-family: ui-monospace, 'Cascadia Code', 'SF Mono', Menlo, monospace;
}

.hint {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.55;
  color: var(--dash-muted);
}

.hint code {
  font-size: 0.82em;
  padding: 0.08rem 0.3rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--dash-border);
}

.perm-demo {
  margin-top: 0.5rem;
}

.perm-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.65rem;
}

.btn-refresh {
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.4rem 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--dash-border);
  background: rgba(255, 255, 255, 0.04);
  color: var(--dash-muted);
  cursor: pointer;
}

.btn-refresh:hover:not(:disabled) {
  color: var(--dash-accent);
  border-color: rgba(228, 184, 106, 0.35);
}

.btn-refresh:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.perm-meta {
  margin: 0 0 0.75rem;
  font-size: 0.85rem;
  color: var(--dash-muted);
  line-height: 1.55;
}

.perm-meta code {
  font-size: 0.82em;
  padding: 0.08rem 0.3rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--dash-border);
}

.hint-inline {
  color: var(--dash-muted);
}

.err-inline {
  color: #ff8b8b;
}

.perm-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.pill-btn {
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.45rem 0.85rem;
  border-radius: 999px;
  border: 1px solid rgba(228, 184, 106, 0.35);
  background: rgba(228, 184, 106, 0.1);
  color: var(--dash-text);
  cursor: default;
}

.pill-btn.danger {
  border-color: rgba(255, 139, 139, 0.45);
  background: rgba(255, 139, 139, 0.08);
}
</style>
