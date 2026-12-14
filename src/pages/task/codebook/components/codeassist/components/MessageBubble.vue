<template>
  <article class="message" :class="message.role === AIMessageRole.USER ? 'is-user' : 'is-assistant'">
    <div class="message-meta">
      <span>{{ message.role === AIMessageRole.USER ? "你" : "AI 助手" }}</span>
      <span v-if="message.ctime > 0">{{ formatTime(message.ctime) }}</span>
    </div>

    <div v-if="showContent" class="message-content">
      <div
        v-if="message.role === AIMessageRole.ASSISTANT && hasTimeline"
        class="progress-block"
      >
        <!-- 结构化步骤时间线（思考 / Skill / 工具与耗时，支持流式到完成平滑折叠） -->
        <template v-if="message.steps?.length">
          <div class="progress-summary" :class="{ open: timelineExpanded }">
            <button type="button" class="progress-toggle" @click="toggleTimeline">
              <span v-if="message.status === AIMessageStatus.STREAMING && !message.content" class="step-mark is-active">●</span>
              <span>{{ timelineSummaryLabel }}</span>
              <span v-if="totalStepDuration > 0">· {{ formatLatency(totalStepDuration) }}</span>
              <span class="toggle-arrow">{{ timelineExpanded ? "▴" : "▾" }}</span>
            </button>
            <div class="timeline-collapse" :class="{ 'is-open': timelineExpanded }">
              <ul class="progress-steps is-compact">
                <li
                  v-for="step in message.steps"
                  :key="step.id"
                  :class="stepRowClass(step)"
                >
                  <div
                    class="step-row"
                    :class="{ 'is-expandable': Boolean(step.summary) }"
                    @click="step.summary && toggleStepDetail(step.id)"
                  >
                    <span class="step-mark">{{ stepMark(step.status) }}</span>
                    <span class="step-kind" :class="step.kind">{{ stepKindLabel(step.kind) }}</span>
                    <span class="step-title">{{ step.title }}</span>
                    <button
                      v-if="extractStepFilePath(step)"
                      type="button"
                      class="step-file-link"
                      title="在编辑器中打开该文件"
                      @click.stop="$emit('open-file', { path: extractStepFilePath(step) })"
                    >
                      打开
                    </button>
                    <span v-if="step.duration_ms > 0" class="step-duration">{{ formatLatency(step.duration_ms) }}</span>
                    <span v-if="step.summary" class="step-chevron">{{ isStepExpanded(step.id) ? "⌄" : "›" }}</span>
                  </div>
                  <pre
                    v-if="step.summary && isStepExpanded(step.id)"
                    class="step-summary-preview"
                  ><code>{{ formatStepSummary(step.summary) }}</code></pre>
                </li>
              </ul>
            </div>
          </div>
        </template>

        <!-- 兼容旧版纯文本进度（同样默认折叠） -->
        <template v-else-if="message.progressSteps?.length">
          <details class="progress-summary">
            <summary>
              <span v-if="message.status === AIMessageStatus.STREAMING" class="step-mark is-active">●</span>
              {{
                message.status === AIMessageStatus.STREAMING
                  ? message.progressText || "正在分析"
                  : `已完成 ${message.progressSteps.length} 步调研与校验`
              }}
            </summary>
            <ul class="progress-steps is-compact">
              <li v-for="(step, idx) in message.progressSteps" :key="`${idx}-${step}`">
                <div class="step-row">
                  <span class="step-mark">✓</span>
                  <span class="step-title">{{ step }}</span>
                </div>
              </li>
            </ul>
          </details>
        </template>
      </div>

      <div
        v-if="message.content && message.role === AIMessageRole.ASSISTANT"
        class="markdown-content"
        v-html="renderedContent"
      />
      <span v-else-if="message.content">{{ message.content }}</span>
      <span
        v-else-if="message.status === AIMessageStatus.STREAMING && !hasTimeline"
        class="thinking-text"
      >
        <i /><i /><i /> {{ message.progressText || "正在分析" }}
      </span>
      <span v-else-if="message.status === AIMessageStatus.COMPLETED">本次回复没有文本说明</span>
    </div>

    <div
      v-if="message.status === AIMessageStatus.FAILED || message.status === AIMessageStatus.CANCELLED"
      class="message-error"
    >
      {{ message.status === AIMessageStatus.CANCELLED ? "生成已停止" : message.error_message || "生成失败" }}
    </div>

    <div
      v-if="message.role === AIMessageRole.ASSISTANT && message.status === AIMessageStatus.COMPLETED"
      class="message-usage"
    >
      <span v-if="message.latency_millis">{{ formatLatency(message.latency_millis) }}</span>
      <span v-if="message.input_tokens || message.output_tokens">
        {{ message.input_tokens + message.output_tokens }} tokens
      </span>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref } from "vue"
import dayjs from "dayjs"
import {
  AIMessageRole,
  AIMessageStatus,
  AIMessageStepKind,
  AIMessageStepStatus
} from "@/api/task/codeassist/ai.enums"
import type { AIMessageStep } from "@/api/task/codeassist/types"
import type { DisplayMessage } from "../composables/useCodeAssistConversation"
import { renderMarkdown } from "../utils/renderMarkdown"

const props = defineProps<{ message: DisplayMessage }>()

defineEmits<{
  (event: "open-file", payload: { nodeId?: number; path?: string }): void
}>()

const timelineExpanded = ref(false)
const expandedStepIDs = ref<Record<string, boolean>>({})

function toggleTimeline() {
  timelineExpanded.value = !timelineExpanded.value
}

function isStepExpanded(stepID: string) {
  return Boolean(expandedStepIDs.value[stepID])
}

function toggleStepDetail(stepID: string) {
  expandedStepIDs.value = {
    ...expandedStepIDs.value,
    [stepID]: !expandedStepIDs.value[stepID]
  }
}

const timelineSummaryLabel = computed(() => {
  const steps = props.message.steps || []
  if (props.message.status === AIMessageStatus.STREAMING) {
    const running = steps.find((s) => s.status === AIMessageStepStatus.RUNNING)
    if (running) return running.title
    return `正在处理（已完成 ${steps.length} 步）`
  }
  return `已完成 ${steps.length} 步执行轨迹`
})

function extractStepFilePath(step: AIMessageStep): string {
  if (step.name !== "read_workspace_files" && step.name !== "search_workspace") {
    return ""
  }
  const summaryFirstLine = step.summary?.split("\n")[0] || ""
  const match = summaryFirstLine.match(/^([^\s（(]+\.[a-zA-Z0-9_-]+)/)
  if (match?.[1]) return match[1]
  const titleMatch = step.title.match(/正在读取：([^\s,，]+)/)
  return titleMatch?.[1] || ""
}

const renderedContent = computed(() => renderMarkdown(props.message.content))
const hasTimeline = computed(() => Boolean(props.message.steps?.length || props.message.progressSteps?.length))
const totalStepDuration = computed(() =>
  (props.message.steps || []).reduce((acc, step) => acc + (step.duration_ms || 0), 0)
)

const stepKindLabels: Record<AIMessageStepKind, string> = {
  [AIMessageStepKind.THINKING]: "思考",
  [AIMessageStepKind.SKILL]: "技能",
  [AIMessageStepKind.TOOL]: "工具"
}

function stepKindLabel(kind: AIMessageStepKind) {
  return stepKindLabels[kind] || "步骤"
}

function stepMark(status: AIMessageStepStatus) {
  if (status === AIMessageStepStatus.RUNNING) return "●"
  if (status === AIMessageStepStatus.FAILED || status === AIMessageStepStatus.DENIED) return "✕"
  return "✓"
}

function stepRowClass(step: AIMessageStep) {
  return {
    "is-active": step.status === AIMessageStepStatus.RUNNING,
    "is-failed": step.status === AIMessageStepStatus.FAILED || step.status === AIMessageStepStatus.DENIED
  }
}

function formatStepSummary(summary: string) {
  return summary
    .split("\n")
    .map((line, idx) => (idx === 0 ? `⎿ ${line}` : `  ${line}`))
    .join("\n")
}

const showContent = computed(
  () =>
    props.message.content ||
    hasTimeline.value ||
    props.message.status === AIMessageStatus.STREAMING ||
    props.message.status === AIMessageStatus.COMPLETED
)

function formatTime(value: number) {
  return dayjs(value).format("HH:mm")
}

function formatLatency(value: number) {
  return value < 1000 ? `${value} ms` : `${(value / 1000).toFixed(1)} s`
}
</script>

<style scoped lang="scss">
.message {
  max-width: 92%;
  margin-bottom: 14px;

  &.is-user {
    margin-left: auto;

    .message-meta {
      justify-content: flex-end;
    }

    .message-content {
      color: #fff;
      background: linear-gradient(135deg, #2563eb, #4f46e5);
      border-radius: 13px 13px 4px;
      box-shadow: 0 5px 14px rgba(37, 99, 235, 0.14);
    }
  }

  &.is-assistant .message-content {
    color: var(--el-text-color-primary);
    background: #fff;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 4px 13px 13px;
    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.025);
    white-space: normal;
  }
}

.message-meta,
.message-usage {
  display: flex;
  align-items: center;
}

.message-meta {
  justify-content: space-between;
  margin: 0 4px 5px;
  color: var(--el-text-color-placeholder);
  font-size: 10px;
}

.message-content {
  padding: 10px 12px;
  font-size: 12px;
  line-height: 1.72;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.markdown-content {
  min-width: 0;

  :deep(> :first-child) {
    margin-top: 0;
  }

  :deep(> :last-child) {
    margin-bottom: 0;
  }

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4),
  :deep(h5),
  :deep(h6) {
    margin: 14px 0 7px;
    color: #172033;
    font-weight: 700;
    line-height: 1.35;
  }

  :deep(h1) {
    font-size: 17px;
  }

  :deep(h2) {
    font-size: 15px;
  }

  :deep(h3) {
    font-size: 14px;
  }

  :deep(h4),
  :deep(h5),
  :deep(h6) {
    font-size: 12px;
  }

  :deep(p) {
    margin: 0 0 9px;
  }

  :deep(ul),
  :deep(ol) {
    margin: 6px 0 10px;
    padding-left: 21px;
  }

  :deep(li) {
    margin: 3px 0;
  }

  :deep(blockquote) {
    margin: 9px 0;
    padding: 7px 10px;
    color: #64748b;
    background: #f8fafc;
    border-left: 3px solid #93c5fd;
  }

  :deep(code) {
    padding: 1px 4px;
    color: #be185d;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    background: #f1f5f9;
    border-radius: 4px;
  }

  :deep(pre) {
    max-width: 100%;
    margin: 9px 0 11px;
    overflow: auto;
    padding: 10px 11px;
    color: #dbeafe;
    background: #172033;
    border: 1px solid #26354d;
    border-radius: 7px;
    line-height: 1.55;
  }

  :deep(pre code) {
    padding: 0;
    color: inherit;
    background: transparent;
    border-radius: 0;
    white-space: pre;
  }

  :deep(a) {
    color: #2563eb;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  :deep(hr) {
    height: 1px;
    margin: 12px 0;
    background: #e2e8f0;
    border: 0;
  }

  :deep(table) {
    display: block;
    max-width: 100%;
    margin: 9px 0 11px;
    overflow-x: auto;
    border-spacing: 0;
    border-collapse: collapse;
  }

  :deep(th),
  :deep(td) {
    padding: 5px 8px;
    border: 1px solid #dbe3ed;
    text-align: left;
    white-space: nowrap;
  }

  :deep(th) {
    background: #f8fafc;
    font-weight: 700;
  }
}

.progress-block {
  margin-bottom: 6px;
}

.progress-summary {
  color: var(--el-text-color-secondary);
  font-size: 10px;
}

.progress-toggle {
  cursor: pointer;
  user-select: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  background: #f1f5f9;
  border: 0;
  border-radius: 6px;
  color: inherit;
  font-size: 10px;
  line-height: 1.4;
  transition: background-color 0.15s ease;

  &:hover {
    background: #e2e8f0;
  }

  .toggle-arrow {
    font-size: 9px;
    opacity: 0.7;
  }
}

.timeline-collapse {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows 0.22s ease, opacity 0.18s ease;

  &.is-open {
    grid-template-rows: 1fr;
    opacity: 1;
  }

  > .progress-steps {
    overflow: hidden;
  }
}

.step-file-link {
  flex-shrink: 0;
  padding: 0 5px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  background: #ffffff;
  color: #2563eb;
  font-size: 9px;
  line-height: 1.45;
  cursor: pointer;

  &:hover {
    border-color: #93c5fd;
    background: #eff6ff;
  }
}

.progress-steps {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 3px;
  color: var(--el-text-color-secondary);
  font-size: 10px;
  line-height: 1.45;

  &.is-compact {
    margin-top: 6px;
    padding-left: 4px;
  }

  li {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .step-row {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    padding: 2px 4px;
    border-radius: 5px;
    transition: background-color 0.15s ease;

    &.is-expandable {
      cursor: pointer;

      &:hover {
        background: #f8fafc;
      }
    }
  }

  .step-chevron {
    flex-shrink: 0;
    color: var(--el-text-color-placeholder);
    font-size: 11px;
    line-height: 1;
  }

  .step-mark {
    flex-shrink: 0;
    color: #16a34a;
    font-size: 9px;
    line-height: 1.5;
  }

  .step-kind {
    flex-shrink: 0;
    padding: 0 4px;
    border-radius: 3px;
    font-size: 9px;
    line-height: 1.45;
    background: #e2e8f0;
    color: #475569;

    &.thinking {
      background: #eef2ff;
      color: #4f46e5;
    }

    &.skill {
      background: #fef3c7;
      color: #b45309;
    }

    &.tool {
      background: #e0f2fe;
      color: #0369a1;
    }
  }

  .step-title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .step-duration {
    flex-shrink: 0;
    color: var(--el-text-color-placeholder);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 9px;
  }

  .step-summary-preview {
    margin: 0 0 2px 14px;
    padding: 4px 6px;
    max-height: 112px;
    overflow: auto;
    border-left: 2px solid #cbd5e1;
    background: #f8fafc;
    border-radius: 0 4px 4px 0;
    color: #475569;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 9.5px;
    line-height: 1.45;
    white-space: pre-wrap;
    word-break: break-all;
  }

  li.is-active {
    color: var(--el-text-color-primary);

    .step-mark {
      color: #4f46e5;
      animation: thinking 1.2s infinite ease-in-out;
    }
  }

  li.is-failed {
    color: var(--el-color-danger);

    .step-mark {
      color: var(--el-color-danger);
    }

    .step-summary-preview {
      border-left-color: var(--el-color-danger-light-5);
      background: #fef2f2;
      color: #b91c1c;
    }
  }
}

.thinking-text {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--el-text-color-secondary);

  i {
    width: 4px;
    height: 4px;
    background: #94a3b8;
    border-radius: 50%;
    animation: thinking 1.2s infinite ease-in-out;

    &:nth-child(2) {
      animation-delay: 0.15s;
    }

    &:nth-child(3) {
      animation-delay: 0.3s;
    }
  }
}

.message-error {
  margin: 5px 4px 0;
  color: var(--el-color-danger);
  font-size: 10px;
}

.message-usage {
  justify-content: flex-end;
  gap: 8px;
  margin: 4px 4px 0;
  color: var(--el-text-color-placeholder);
  font-size: 9px;
}

@keyframes thinking {
  0%,
  60%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }

  30% {
    opacity: 1;
    transform: translateY(-2px);
  }
}
</style>
