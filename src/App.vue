<script setup lang="ts">
/** 根组件：仅渲染路由出口，具体布局在 MainLayout 与各页面中 */
import { RouterView } from 'vue-router'
</script>

<template>
  <RouterView />
</template>
