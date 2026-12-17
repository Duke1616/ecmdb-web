<template>
  <div class="log-console-container" v-loading="loading">
    <template v-if="execution">
      <div class="main-header">
        <div class="status-summary">
          <EnumTag :value="execution.status" :map="STATUS_MAP" />
          <div class="node-badge">
            <el-icon><Coordinate /></el-icon>
            <span>{{ execution.executor_node_id || "未知节点" }}</span>
          </div>
        </div>
        <div class="flex-spacer" />
        <div class="header-actions">
          <div class="control-unit" v-if="isRunning">
            <span class="label">自动跟踪</span>
            <el-switch v-model="autoRefresh" size="small" />
          </div>
          <div class="action-divider" v-if="isRunning" />
          <div class="btn-cluster">
            <el-tooltip v-if="isRunning && canTerminate" content="停止当前批次" placement="bottom">
              <el-button
                :icon="VideoPause"
                type="danger"
                circle
                plain
                :loading="terminating"
                :disabled="loading"
                @click="handleTerminate"
              />
            </el-tooltip>
            <el-button
              :icon="Refresh"
              circle
              size="default"
              :disabled="loading"
              title="刷新日志"
              @click="resetAndFetch"
            />
            <el-tooltip v-if="execution.task_result" content="切换至结构化输出" placement="bottom">
              <el-button
                :icon="Monitor"
                :type="activeTab === 'result' ? 'primary' : 'info'"
                circle
                :plain="activeTab !== 'result'"
                @click="activeTab = 'result'"
              />
            </el-tooltip>
          </div>
        </div>
      </div>

      <div class="console-body">
        <div class="console-title-bar">
          <div class="tab-nav">
            <template v-for="tab in tabs" :key="tab.id">
              <span v-if="tab.dividerBefore" class="tab-divider" />
              <button
                type="button"
                class="tab-item"
                :class="{ 'is-active': activeTab === tab.id }"
                :aria-pressed="activeTab === tab.id"
                @click="activeTab = tab.id"
              >
                <el-icon><component :is="tab.icon" /></el-icon>
                {{ tab.label }}
              </button>
            </template>
          </div>
          <div class="spacer" />
          <span class="sync-time" v-if="activeTab === 'stdout' && lastRefreshTime">
            <el-icon><Clock /></el-icon>同步于 {{ lastRefreshTime }}
          </span>
          <div class="tab-actions" v-if="activeTab === 'result' && parsedResult">
            <el-button size="small" type="primary" link :icon="CopyDocument" @click="handleCopyResult">
              复制结果
            </el-button>
          </div>
        </div>

        <ExecutionInputPanel
          v-if="canViewParameters && (activeTab === 'parameters' || activeTab === 'variables')"
          :key="execution.id"
          :execution-id="execution.id"
          :task-id="execution.task_id"
          :section="activeTab"
        />
        <ConsolePanel
          v-else-if="activeTab === 'stdout'"
          ref="consoleRef"
          :code="fullLogs"
          language="text"
          :ansi="true"
          empty-title="该实例暂无日志流"
          empty-hint="执行开始后，日志会实时输出到这里"
        />
        <ConsolePanel
          v-else-if="activeTab === 'result'"
          :code="parsedResult?.formatted ?? ''"
          :language="parsedResult?.isJson ? 'json' : 'text'"
          empty-title="该实例暂无结构化输出"
          empty-hint="执行结束后，任务回传的结果会显示在这里"
        >
          <template v-if="parsedResult?.summary" #header>
            <div class="result-summary-bar">
              <el-icon class="summary-icon"><InfoFilled /></el-icon>
              <span class="summary-text">{{ parsedResult.summary }}</span>
            </div>
          </template>
        </ConsolePanel>
      </div>
    </template>
    <div v-else class="empty-view">
      <el-icon class="icon"><Pointer /></el-icon>
      <h3>请选择监控实例以查看日志</h3>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue"
import type { Component } from "vue"
import {
  Refresh,
  Coordinate,
  Monitor,
  Clock,
  Pointer,
  VideoPause,
  Operation,
  Key,
  Document,
  DataAnalysis,
  CopyDocument,
  InfoFilled
} from "@element-plus/icons-vue"
import { ElMessage, ElMessageBox } from "element-plus"
import type { TaskExecutionVO } from "@/api/task/manager/type"
import { terminateExecutionApi } from "@/api/task/manager"
import ConsolePanel from "@/common/components/ConsolePanel/index.vue"
import EnumTag from "@/common/components/EnumTag/index.vue"
import type { TagInfo } from "@/common/components/EnumTag/index.vue"
import { TASK_CAPABILITIES } from "@/common/auth/capability"
import { usePermission } from "@/common/composables/usePermission"
import { useLogConsoleStream } from "../composables/useLogConsoleStream"
import ExecutionInputPanel from "./ExecutionInputPanel.vue"

interface Props {
  execution: TaskExecutionVO | null
}

const props = defineProps<Props>()
const emit = defineEmits<{ terminated: [] }>()
const consoleRef = ref<InstanceType<typeof ConsolePanel>>()
const terminating = ref(false)
const outputTabs = [
  { id: "stdout", label: "控制台输出", icon: Document },
  { id: "result", label: "结构化输出", icon: DataAnalysis }
] as const
const inputTabs = [
  { id: "variables", label: "变量输入", icon: Key },
  { id: "parameters", label: "参数输入", icon: Operation }
] as const
export type ConsoleTab = "stdout" | "result" | "variables" | "parameters"
interface ConsoleTabItem {
  id: ConsoleTab
  label: string
  icon: Component
  dividerBefore?: boolean
}
const activeTab = defineModel<ConsoleTab>("activeTab", { required: true })

const { hasPermission } = usePermission()
const canTerminate = computed(() => hasPermission(TASK_CAPABILITIES.Manager.Stop))
const canViewParameters = computed(
  () =>
    hasPermission(TASK_CAPABILITIES.Manager.ExecutionParameters) && hasPermission(TASK_CAPABILITIES.Manager.Executions)
)

// 输入组与输出组之间用分隔线隔开，由首个输入 Tab 负责带出。
const tabs = computed<ConsoleTabItem[]>(() => {
  if (!canViewParameters.value) return [...outputTabs]
  return [...outputTabs, { ...inputTabs[0], dividerBefore: true }, ...inputTabs.slice(1)]
})
watch(
  tabs,
  (visibleTabs) => {
    if (!visibleTabs.some((tab) => tab.id === activeTab.value)) activeTab.value = "stdout"
  },
  { immediate: true }
)

const STATUS_MAP: Record<string, TagInfo> = {
  WAITING_PULL: { type: "warning", text: "等待执行" },
  PREPARE: { type: "warning", text: "准备中" },
  RUNNING: { type: "primary", text: "进行中" },
  SUCCESS: { type: "success", text: "成功" },
  FAILED: { type: "danger", text: "失败" },
  FAILED_RETRYABLE: { type: "warning", text: "等待重试" },
  FAILED_RESCHEDULED: { type: "warning", text: "等待重调度" },
  CANCELLED: { type: "info", text: "已停止" },
  TERMINATED: { type: "info", text: "已停止" },
  PREEMPTED: { type: "warning", text: "已抢占" }
}

const { fullLogs, loading, lastRefreshTime, autoRefresh, isRunning, resetAndFetch } = useLogConsoleStream(
  () => props.execution,
  () => consoleRef.value?.scrollToBottom()
)

/**
 * 解析并格式化 FD3 回传的结构化任务结果
 */
const parsedResult = computed(() => {
  const raw = props.execution?.task_result?.trim()
  if (!raw) return null
  try {
    const data = JSON.parse(raw)
    return {
      isJson: true,
      formatted: JSON.stringify(data, null, 2),
      summary: typeof data === "object" && data !== null && "summary" in data ? String(data.summary) : null,
      raw
    }
  } catch {
    return {
      isJson: false,
      formatted: raw,
      summary: null,
      raw
    }
  }
})

/**
 * 复制结构化结果内容至剪贴板
 */
const handleCopyResult = async () => {
  if (!parsedResult.value?.formatted) return
  try {
    await navigator.clipboard.writeText(parsedResult.value.formatted)
    ElMessage.success("结果已复制到剪贴板")
  } catch {
    const textarea = document.createElement("textarea")
    textarea.value = parsedResult.value.formatted
    textarea.style.position = "fixed"
    textarea.style.opacity = "0"
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand("copy")
    document.body.removeChild(textarea)
    ElMessage.success("结果已复制到剪贴板")
  }
}

const handleTerminate = async () => {
  if (!props.execution || terminating.value) return
  try {
    const { value } = await ElMessageBox.prompt("停止后无法恢复，请填写终止原因。", "停止当前批次", {
      confirmButtonText: "停止执行",
      cancelButtonText: "取消",
      confirmButtonClass: "el-button--danger",
      inputPlaceholder: "例如：参数配置错误，需要重新执行",
      inputValue: "管理员手动终止",
      inputValidator: (value) => {
        const reason = value.trim()
        if (!reason) return "请输入终止原因"
        if ([...reason].length > 500) return "终止原因不能超过 500 字"
        return true
      },
      type: "warning",
      draggable: true
    })
    terminating.value = true
    await terminateExecutionApi(props.execution.id, value.trim())
    ElMessage.success("已提交停止请求")
    emit("terminated")
  } catch (error) {
    if (error !== "cancel" && error !== "close") {
      const message = error instanceof Error ? error.message : "停止执行失败"
      ElMessage.error(message || "停止执行失败")
    }
  } finally {
    terminating.value = false
  }
}
</script>

<style scoped lang="scss">
.log-console-container {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  min-height: 0;
  overflow: hidden;
}
.main-header {
  // 与左侧列表头同高，两条分隔线才能在交界处对齐。
  height: 52px;
  padding: 0 24px;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  background: #fdfdfd;
  .status-summary {
    display: flex;
    align-items: center;
    gap: 16px;
    .node-badge {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 11px;
      color: #64748b;
      padding: 6px 10px;
      background: #f3f4f6;
      border-radius: 6px;
      font-weight: 600;
    }
  }
  .header-actions {
    display: flex;
    align-items: center;
    gap: 16px;
    .control-unit {
      display: flex;
      align-items: center;
      gap: 10px;
      .label {
        font-size: 11px;
        color: #94a3b8;
        font-weight: 800;
        text-transform: uppercase;
      }
    }
  }
}
.console-body {
  flex: 1;
  min-width: 0;
  padding: 0 24px 24px 24px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  .console-title-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    padding: 12px 0;
    gap: 12px;

    .tab-nav {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      background: #f1f5f9;
      padding: 3px;
      border-radius: 8px;
      gap: 2px;

      .tab-divider {
        width: 1px;
        height: 16px;
        margin: 0 6px;
        background: #cbd5e1;
      }

      .tab-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
        border: none;
        background: transparent;
        color: #64748b;
        font-size: 12px;
        font-weight: 600;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.2s ease;

        &:hover {
          color: #1e293b;
        }

        &.is-active {
          background: #ffffff;
          color: #2563eb;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        }
      }
    }

    .sync-time {
      margin-left: auto;
      font-size: 11px;
      color: #94a3b8;
      font-family: monospace;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .tab-actions {
      margin-left: auto;
      display: flex;
      align-items: center;
    }
  }
  .result-summary-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    background: rgba(16, 185, 129, 0.12);
    border-bottom: 1px solid rgba(16, 185, 129, 0.2);
    color: #34d399;
    font-size: 12px;
    line-height: 1.5;

    .summary-icon {
      font-size: 15px;
      flex-shrink: 0;
    }

    .summary-text {
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
      word-break: break-all;
    }
  }
}
.empty-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  .icon {
    font-size: 48px;
    color: #f1f5f9;
    margin-bottom: 16px;
  }
  h3 {
    color: #94a3b8;
    font-size: 15px;
    font-weight: 600;
  }
}
.flex-spacer {
  flex: 1;
}
.action-divider {
  width: 1px;
  height: 16px;
  background: #e2e8f0;
}
</style>
