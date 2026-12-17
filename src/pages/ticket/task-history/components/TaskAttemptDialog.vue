<template>
  <FormDialog
    v-model="visible"
    title="自动化执行记录"
    :subtitle="`Task #${taskId} · 查看每次提交的运行日志与输入输出`"
    width="1180px"
    top="4vh"
    header-icon="Monitor"
    :show-footer="false"
    :full-height="true"
    @opened="initData"
    @closed="reset"
  >
    <div class="attempt-console">
      <aside class="attempt-sidebar" v-loading="loading">
        <header class="sidebar-header">
          <div>
            <span class="sidebar-title">执行尝试</span>
            <span class="sidebar-count">{{ attempts.length }}</span>
          </div>
          <el-button :icon="Refresh" link class="refresh-button" @click="refresh" />
        </header>

        <el-scrollbar class="attempt-scrollbar">
          <div v-if="attempts.length" class="attempt-list">
            <button
              v-for="attempt in attempts"
              :key="attempt.id"
              type="button"
              class="attempt-item"
              :class="[`is-${attempt.status.toLowerCase()}`, { 'is-active': currentAttempt?.id === attempt.id }]"
              @click="selectAttempt(attempt)"
            >
              <i class="status-rail" />
              <span class="attempt-content">
                <span class="attempt-heading">
                  <strong>v{{ attempt.attempt_no }}</strong>
                  <span class="duration">{{ formatDuration(attempt) }}</span>
                </span>
                <span class="attempt-meta">
                  <span class="attempt-status"><i />{{ attemptStatusText(attempt.status) }}</span>
                  <span class="runner">{{ runnerLabel(attempt) }}</span>
                </span>
                <span class="attempt-time">
                  <span>{{ formatDate(attempt.ctime) }}</span>
                  <span>{{ formatClock(attempt.ctime) }}</span>
                </span>
              </span>
            </button>
          </div>
          <el-empty v-else :image-size="56" description="暂无执行尝试" />
        </el-scrollbar>
      </aside>

      <main v-if="currentAttempt" class="attempt-main">
        <header class="main-header">
          <div class="attempt-summary">
            <span class="version-mark">v{{ currentAttempt.attempt_no }}</span>
            <span class="status-pill" :class="`is-${currentAttempt.status.toLowerCase()}`">
              <i />{{ attemptStatusText(currentAttempt.status) }}
            </span>
            <i class="summary-divider" />
            <span class="meta-chip"
              ><el-icon><Cpu /></el-icon>{{ runnerLabel(currentAttempt) }}</span
            >
            <span class="meta-chip"
              ><el-icon><Guide /></el-icon>{{ routeOrigin(currentAttempt) }}</span
            >
            <span class="meta-chip"
              ><el-icon><Monitor /></el-icon>Execution #{{ currentAttempt.execution_id || "-" }}</span
            >
          </div>
          <div class="console-actions">
            <label v-if="isRunning" class="auto-refresh">
              <span>自动刷新</span>
              <el-switch v-model="autoRefresh" size="small" />
            </label>
            <el-button :icon="Refresh" circle :loading="logLoading" @click="refresh" />
          </div>
        </header>

        <nav class="view-tabs">
          <template v-for="item in views" :key="item.value">
            <span v-if="item.dividerBefore" class="tab-divider" />
            <button type="button" :class="{ 'is-active': activeView === item.value }" @click="activeView = item.value">
              <el-icon><component :is="item.icon" /></el-icon>{{ item.label }}
            </button>
          </template>
          <div class="view-meta">
            <span v-if="activeView === 'logs' && lastSyncTime" class="sync-time">
              <el-icon><Clock /></el-icon>同步于 {{ lastSyncTime }}
            </span>
            <div v-else-if="isInputView" class="input-switch">
              <button
                type="button"
                :class="{ 'is-active': inputMode === 'effective' }"
                @click="inputMode = 'effective'"
              >
                执行输入
              </button>
              <button type="button" :class="{ 'is-active': inputMode === 'raw' }" @click="inputMode = 'raw'">
                原始工单输入
              </button>
            </div>
          </div>
        </nav>

        <section class="console-section">
          <div v-if="isInputView" v-loading="inputLoading" :key="currentAttempt.request_id" class="input-view">
            <div v-if="inputMode === 'effective'" class="input-panel">
              <ExecutionInput
                v-if="inputSnapshot"
                :key="inputSection"
                :snapshot="inputSnapshot"
                :section="inputSection"
              />
              <ConsolePanel v-else :empty-title="emptyTitle" empty-hint="可切换查看原始工单输入" />
            </div>
            <ConsolePanel v-else>
              <template #header>
                <header class="raw-input-head">
                  <el-icon><Document /></el-icon>
                  <span>原始工单输入</span>
                  <span v-if="rawInput.expandedKeys.length" class="embedded-note">
                    已展开内嵌 JSON 字符串：{{ rawInput.expandedKeys.join("、") }}
                  </span>
                  <label class="embedded-toggle">
                    <span>展开内嵌 JSON</span>
                    <el-switch v-model="expandEmbedded" size="small" />
                  </label>
                </header>
              </template>
              <pre class="raw-input-body">{{ rawInput.text }}</pre>
            </ConsolePanel>
          </div>
          <ConsolePanel
            v-else
            v-loading="activeView === 'logs' && logLoading"
            :key="`${currentAttempt.id}-${activeView}`"
            :code="displayContent"
            :language="activeView === 'logs' ? 'text' : 'json'"
            :empty-title="emptyDescription"
            :empty-hint="emptyHint"
          />
        </section>
      </main>

      <div v-else class="empty-main">
        <el-icon><Pointer /></el-icon>
        <h3>请选择执行尝试</h3>
        <p>选择左侧版本后可查看完整运行信息</p>
      </div>
    </div>
  </FormDialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue"
import {
  Clock,
  Cpu,
  DataAnalysis,
  Document,
  Guide,
  Key,
  Monitor,
  Operation,
  Pointer,
  Refresh
} from "@element-plus/icons-vue"
import { FormDialog } from "@/common/components/Dialogs"
import ConsolePanel from "@/common/components/ConsolePanel/index.vue"
import ExecutionInput from "@/common/components/ExecutionInput/index.vue"
import { getTaskAttemptInputApi } from "@/api/ticket/task"
import { AutomationAttemptStatus, type AutomationAttempt } from "@/api/ticket/task/types/task"
import type { ExecutionInputSnapshot } from "@@/types/executionInput"
import { TICKET_CAPABILITIES } from "@/common/auth/capability"
import { usePermission } from "@/common/composables/usePermission"
import { useTaskAttemptConsole } from "../composables/useTaskAttemptConsole"
import { formatEmbeddedJson } from "../utils/embeddedJson"

type ViewType = "logs" | "output" | "variables" | "parameters"

import type { TaskID } from "@/api/ticket/manager/types/manager"

const props = defineProps<{ modelValue: boolean; taskId: TaskID }>()
const emit = defineEmits<{ (event: "update:modelValue", value: boolean): void }>()
const activeView = ref<ViewType>("logs")
const inputSnapshot = ref<ExecutionInputSnapshot>()
const inputLoading = ref(false)
const inputError = ref("")
const inputMode = ref<"effective" | "raw">("effective")
const expandEmbedded = ref(true)
const { hasPermission } = usePermission()
const canInspectInput = computed(() => hasPermission(TICKET_CAPABILITIES.Task.ExecutionInput))
const emptyTitle = computed(
  () => inputError.value || (canInspectInput.value ? "暂无实际执行快照" : "当前权限不可查看执行输入")
)
const isInputView = computed(() => activeView.value === "variables" || activeView.value === "parameters")
const inputSection = computed<"variables" | "parameters">(() =>
  activeView.value === "parameters" ? "parameters" : "variables"
)

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit("update:modelValue", value)
})

const {
  attempts,
  currentAttempt,
  loading,
  logLoading,
  logs,
  lastSyncTime,
  autoRefresh,
  isRunning,
  initData: initialize,
  selectAttempt: select,
  refresh,
  reset
} = useTaskAttemptConsole(() => props.taskId)

const rawInput = computed(() => formatEmbeddedJson(currentAttempt.value?.input, expandEmbedded.value))

const inputLoadedKey = ref("")

watch(
  [
    visible,
    activeView,
    () => props.taskId,
    () => currentAttempt.value?.id,
    () => currentAttempt.value?.execution_id,
    canInspectInput
  ],
  async ([open, , taskId, attemptId, executionId, allowed], _previous, onCleanup) => {
    const key = attemptId && executionId ? `${attemptId}:${executionId}` : ""
    // 换版本或重新打开时清空，避免展示上一个版本的快照。
    if (!open || inputLoadedKey.value !== key) {
      inputSnapshot.value = undefined
      inputError.value = ""
      inputLoading.value = false
      inputLoadedKey.value = ""
      inputMode.value = "effective"
    }
    if (!open || !isInputView.value) return
    // 没有执行实例或没有查看权限时，只有原始工单输入可看。
    if (!attemptId || !executionId || !allowed) {
      inputMode.value = "raw"
      return
    }
    // 变量与参数共用一份快照，来回切换不重复请求。
    if (inputLoadedKey.value === key) return

    let active = true
    onCleanup(() => {
      active = false
    })
    inputLoading.value = true
    try {
      const { data } = await getTaskAttemptInputApi(taskId, attemptId)
      if (!active) return
      inputSnapshot.value = data.input
      inputLoadedKey.value = key
      if (!data.input) inputMode.value = "raw"
    } catch {
      if (!active) return
      inputError.value = "执行输入加载失败"
      inputLoadedKey.value = key
      inputMode.value = "raw"
    } finally {
      if (active) inputLoading.value = false
    }
  }
)

const views = [
  { value: "logs" as const, label: "运行日志", icon: Monitor },
  { value: "output" as const, label: "执行输出", icon: DataAnalysis },
  { value: "variables" as const, label: "变量输入", icon: Key, dividerBefore: true },
  { value: "parameters" as const, label: "参数输入", icon: Operation }
]

const initData = async () => {
  activeView.value = "logs"
  await initialize()
}

const selectAttempt = async (attempt: AutomationAttempt) => {
  activeView.value = "logs"
  await select(attempt)
}

const runnerLabel = (attempt: AutomationAttempt) =>
  attempt.runner_id > 0 ? `Runner #${attempt.runner_id}` : "历史执行"

const routeOrigin = (attempt: AutomationAttempt) =>
  attempt.route_rule_id > 0 ? `路由规则 #${attempt.route_rule_id}` : "节点默认 Runner"

const prettyOutput = (attempt: AutomationAttempt) => {
  const content = attempt.output || attempt.error
  if (!content) return ""
  try {
    return JSON.stringify(JSON.parse(content), null, 2)
  } catch {
    return content
  }
}

const displayContent = computed(() => {
  if (!currentAttempt.value) return ""
  if (activeView.value === "logs") return logs.value
  return prettyOutput(currentAttempt.value)
})

const emptyDescription = computed(() => {
  if (activeView.value === "logs" && !currentAttempt.value?.execution_id) return "尚未创建 etask Execution"
  if (activeView.value === "output" && isRunning.value) return "执行尚未结束"
  return "暂无内容"
})
const emptyHint = computed(() => {
  if (activeView.value === "logs" && !currentAttempt.value?.execution_id) return "工单提交后才会创建执行实例"
  if (activeView.value === "output" && isRunning.value) return "执行结束后，任务回传的结果会显示在这里"
  return ""
})

const attemptStatusText = (status: AutomationAttemptStatus) =>
  ({
    [AutomationAttemptStatus.Submitting]: "提交中",
    [AutomationAttemptStatus.Running]: "运行中",
    [AutomationAttemptStatus.Success]: "成功",
    [AutomationAttemptStatus.Failed]: "失败",
    [AutomationAttemptStatus.Cancelled]: "已取消"
  })[status]

const formatDate = (value: number) =>
  new Date(value).toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" })
const formatClock = (value: number) => new Date(value).toLocaleTimeString("zh-CN", { hour12: false })

const formatDuration = (attempt: AutomationAttempt) => {
  if (!attempt.completed_at) return attempt.status === AutomationAttemptStatus.Running ? "运行中" : "等待中"
  const start = attempt.submitted_at || attempt.ctime
  const seconds = Math.max(0, (attempt.completed_at - start) / 1000)
  return seconds < 60 ? `${seconds.toFixed(1)}s` : `${(seconds / 60).toFixed(1)}m`
}
</script>

<style scoped lang="scss">
.attempt-console {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: #fff;
}

.attempt-sidebar {
  display: flex;
  width: 300px;
  flex-direction: column;
  flex-shrink: 0;
  border-right: 1px solid #e9eef5;
  background: #f8fafc;
}

.sidebar-header {
  display: flex;
  height: 52px;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  border-bottom: 1px solid #edf1f6;
  background: #fff;
}

.sidebar-title {
  color: #475569;
  font-size: 12px;
  font-weight: 700;
}

.sidebar-count {
  margin-left: 7px;
  padding: 1px 7px;
  border-radius: 10px;
  background: #eef2ff;
  color: #4f46e5;
  font-size: 11px;
  font-weight: 700;
}

.refresh-button {
  color: #6366f1;
  font-size: 16px;
}

.attempt-scrollbar {
  flex: 1;
}

.attempt-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
}

.attempt-item {
  display: flex;
  min-height: 74px;
  padding: 0;
  overflow: hidden;
  border: 1px solid #edf1f6;
  border-radius: 10px;
  background: #fff;
  cursor: pointer;
  font: inherit;
  text-align: left;
  transition: 0.2s ease;

  &:hover {
    border-color: #cbd5e1;
    box-shadow: 0 4px 12px rgb(15 23 42 / 5%);
    transform: translateY(-1px);
  }

  &.is-active {
    border-color: #818cf8;
    box-shadow: 0 0 0 2px rgb(99 102 241 / 8%);
  }

  .status-rail {
    width: 4px;
    background: #94a3b8;
  }

  &.is-success .status-rail {
    background: #10b981;
  }
  &.is-failed .status-rail {
    background: #ef4444;
  }
  &.is-running .status-rail,
  &.is-submitting .status-rail {
    background: #6366f1;
  }
  &.is-cancelled .status-rail {
    background: #94a3b8;
  }
}

.attempt-content {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  justify-content: center;
  padding: 6px 14px;
}

.attempt-heading,
.attempt-meta,
.attempt-status,
.attempt-time {
  display: flex;
  align-items: center;
}

.attempt-heading {
  justify-content: space-between;

  strong {
    color: #1e293b;
    font-size: 15px;
  }
  .duration {
    color: #64748b;
    font-size: 11px;
    font-weight: 600;
  }
}

.attempt-status {
  flex-shrink: 0;
  gap: 5px;
  color: #64748b;
  font-size: 11px;

  i {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #94a3b8;
  }
}

.attempt-meta {
  min-width: 0;
  justify-content: space-between;
  gap: 8px;
  color: #94a3b8;
  font-size: 11px;
}

.runner {
  flex-shrink: 0;
}

.attempt-time {
  justify-content: space-between;
  color: #a8b2c1;
  font-size: 11px;
  font-weight: 400;
}

.attempt-main {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.main-header {
  display: flex;
  // 与左侧尝试列表头同高，两条分隔线才能在交界处对齐。
  height: 52px;
  align-items: center;
  justify-content: space-between;
  padding: 0 22px;
  border-bottom: 1px solid #edf1f6;
}

.attempt-summary,
.console-actions,
.auto-refresh {
  display: flex;
  align-items: center;
}

.attempt-summary {
  gap: 10px;
}
.console-actions {
  gap: 14px;
}
.auto-refresh {
  gap: 8px;
  color: #94a3b8;
  font-size: 11px;
  font-weight: 600;
}

.version-mark {
  color: #1e293b;
  font-size: 16px;
  font-weight: 800;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
  font-size: 11px;
  font-weight: 700;

  i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }
  &.is-success {
    background: #ecfdf5;
    color: #059669;
  }
  &.is-failed {
    background: #fef2f2;
    color: #dc2626;
  }
  &.is-running,
  &.is-submitting {
    background: #eef2ff;
    color: #4f46e5;
  }
  &.is-cancelled {
    background: #f1f5f9;
    color: #64748b;
  }
}

.summary-divider {
  width: 1px;
  height: 16px;
  background: #e2e8f0;
}

// 与任务管理端日志面板的节点徽标保持同一族视觉，三个来源信息统一成等高的徽标。
.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 10px;
  border-radius: 6px;
  background: #f3f4f6;
  color: #64748b;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.view-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 10px 22px 12px;

  .tab-divider {
    width: 1px;
    height: 16px;
    margin: 0 6px;
    background: #cbd5e1;
  }

  // 只作用于主 Tab，右侧次级切换的按钮不能继承这里的样式。
  > button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #64748b;
    cursor: pointer;
    font-size: 12px;
    font-weight: 600;

    &:hover {
      background: #f8fafc;
      color: #334155;
    }
    &.is-active {
      background: #eef2ff;
      color: #4f46e5;
    }
  }

  .view-meta {
    display: flex;
    align-items: center;
    margin-left: auto;
  }

  .sync-time {
    display: flex;
    align-items: center;
    gap: 5px;
    color: #a8b1c0;
    font-family: ui-monospace, monospace;
    font-size: 12px;
  }
}

.console-section {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  padding: 0 22px 22px;
}

.input-view {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  // 底部不再留内边距，输入面板才能与日志、输出面板的底边落在同一条线上。
  padding: 2px 8px 0 0;
}

.input-switch {
  display: inline-flex;
  flex-shrink: 0;
  gap: 2px;
  padding: 3px;
  border-radius: 9px;
  background: #f1f5f9;

  button {
    padding: 5px 12px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #64748b;
    cursor: pointer;
    font-size: 12px;
    font-weight: 600;

    &.is-active {
      background: #fff;
      color: #4f46e5;
      box-shadow: 0 1px 3px rgb(0 0 0 / 8%);
    }
  }
}

.input-view > .input-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.input-panel > .input-snapshot {
  flex: 1 1 auto;
  // 显式给满高度，避免百分比基准不确定时面板比其它 Tab 矮一截。
  height: 100%;
  min-height: 0;
}

.raw-input-head {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 16px;
  border-bottom: 1px solid rgb(148 163 184 / 14%);
  background: rgb(15 23 42 / 60%);
  color: #f1f5f9;
  font-size: 13px;
  font-weight: 600;

  > .el-icon:first-child {
    width: 26px;
    height: 26px;
    border-radius: 7px;
    background: rgb(129 140 248 / 14%);
    color: #818cf8;
    font-size: 16px;
  }
}

.embedded-note {
  min-width: 0;
  overflow: hidden;
  color: #94a3b8;
  font-size: 12px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.embedded-toggle {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  color: #94a3b8;
  font-size: 12px;
  font-weight: 500;
}

.raw-input-body {
  flex: 1 1 auto;
  min-height: 0;
  margin: 0;
  padding: 14px 16px;
  overflow: auto;
  color: #cbd5e1;
  font-family: "Fira Code", ui-monospace, monospace;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;

  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-thumb {
    border-radius: 4px;
    background: rgb(148 163 184 / 20%);
  }
}

.empty-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #cbd5e1;

  > .el-icon {
    font-size: 48px;
  }
  h3 {
    margin: 14px 0 4px;
    color: #64748b;
    font-size: 15px;
  }
  p {
    margin: 0;
    font-size: 12px;
  }
}
</style>
