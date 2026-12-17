<template>
  <div class="panel-empty">
    <p class="panel-empty__title">{{ title }}</p>
    <template v-if="hint">
      <span class="panel-empty__rule" />
      <p class="panel-empty__hint">{{ hint }}</p>
    </template>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  hint?: string
}>()
</script>

<style scoped lang="scss">
.panel-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  padding: 24px;
  text-align: center;
}

.panel-empty__title {
  margin: 0;
  color: #cbd5e1;
  font-size: 15px;
  font-weight: 500;
  line-height: 1.6;
}

.panel-empty__rule {
  width: 32px;
  height: 1px;
  margin: 12px 0;
  background: #1e293b;
}

.panel-empty__hint {
  margin: 0;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
}
</style>
