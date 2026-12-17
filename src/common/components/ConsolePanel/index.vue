<template>
  <div class="console-panel">
    <div v-if="$slots.header" class="console-panel__header">
      <slot name="header" />
    </div>
    <div class="console-panel__body">
      <slot v-if="$slots.default" />
      <CodeEditor
        v-else-if="code"
        ref="editorRef"
        class="console-panel__editor"
        :code="code"
        :language="language"
        :read-only="true"
        :ansi="ansi"
        theme="consoleDark"
      />
      <PanelEmpty v-else :title="emptyTitle" :hint="emptyHint" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue"
import CodeEditor from "@@/components/CodeEditor/index.vue"
import PanelEmpty from "@@/components/PanelEmpty/index.vue"

withDefaults(
  defineProps<{
    code?: string
    language?: string
    ansi?: boolean
    emptyTitle?: string
    emptyHint?: string
  }>(),
  { code: "", language: "text", ansi: false, emptyTitle: "暂无内容", emptyHint: "" }
)

const editorRef = ref<InstanceType<typeof CodeEditor>>()

// 日志流式追加后需要跟随滚动，由宿主通过 ref 调用。
const scrollToBottom = () => editorRef.value?.scrollToBottom()

defineExpose({ scrollToBottom })
</script>

<style scoped lang="scss">
.console-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid #1e293b;
  border-radius: 12px;
  background: #020617;
  box-shadow: inset 0 2px 14px rgb(0 0 0 / 40%);
}

.console-panel__header {
  flex-shrink: 0;
}

.console-panel__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.console-panel__editor {
  flex: 1;
  min-width: 0;
  min-height: 0;
}
</style>
