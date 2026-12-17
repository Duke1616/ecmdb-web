<template>
  <div class="input-snapshot" :class="{ 'is-single': props.section }">
    <section v-for="section in sections" :key="section.id" :class="section.id">
      <header v-if="!props.section">
        <el-icon><component :is="section.icon" /></el-icon>
        <h3>{{ section.title }}</h3>
        <span class="count">{{ section.rows.length }}</span>
        <span v-if="section.overrides" class="overrides">{{ section.overrides }} 项覆盖</span>
      </header>

      <div v-if="section.rows.length" class="fields">
        <div class="columns headings">
          <span>名称</span><span>生效值</span><span>来源</span>
        </div>
        <div
          v-for="row in section.rows"
          :key="`${row.group ?? ''}:${row.key}`"
          class="columns field"
        >
          <div class="name">
            <strong v-if="labels?.[row.key]">{{ labels[row.key] }}</strong>
            <code :class="{ secondary: labels?.[row.key] }"
              ><span v-if="row.group">{{ row.group }}.</span>{{ row.key }}</code
            >
          </div>
          <div class="value">
            <span v-if="row.secret" class="secret"
              ><el-icon><Lock /></el-icon>敏感值已隐藏</span
            >
            <span v-else-if="!row.value" class="secondary">空值</span>
            <details v-else-if="row.value.length > 90 || row.value.includes('\n')" class="long-value">
              <summary aria-label="展开或收起完整值">
                <code>{{ row.value }}</code
                ><el-icon><ArrowDown /></el-icon>
              </summary>
            </details>
            <code v-else>{{ row.value }}</code>
          </div>
          <div class="origin">
            <details v-if="isOverridden(row)" class="chain-fold">
              <summary>
                <span class="source">{{ row.source || "未记录" }}</span>
                <el-icon><ArrowDown /></el-icon>
              </summary>
              <ol class="chain-list">
                <li
                  v-for="(item, index) in chainOf(row)"
                  :key="`${item}-${index}`"
                  :class="{ current: index === 0 }"
                >
                  {{ item }}
                </li>
              </ol>
            </details>
            <span v-else class="source" :class="{ muted: !row.source }">{{ row.source || "未记录" }}</span>
          </div>
        </div>
      </div>
      <PanelEmpty v-else :title="section.empty" :hint="section.emptyHint" />
    </section>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { ArrowDown, Key, Lock, Operation } from "@element-plus/icons-vue"
import PanelEmpty from "@@/components/PanelEmpty/index.vue"
import type { ExecutionInputRow, ExecutionInputSnapshot } from "@@/types/executionInput"

const props = defineProps<{
  snapshot: ExecutionInputSnapshot
  labels?: Record<string, string>
  section?: keyof ExecutionInputSnapshot
}>()

// 覆盖链从低到高存储，展示时把当前生效的来源放在最上面，下面依次是被它覆盖的层。
const chainOf = (row: ExecutionInputRow) => (row.chain ? [...row.chain].reverse() : [])
const isOverridden = (row: ExecutionInputRow) => (row.chain?.length ?? 0) > 1

const sections = computed(() =>
  [
    {
      id: "parameters",
      title: "参数输入",
      icon: Operation,
      rows: props.snapshot.parameters,
      empty: "无执行参数",
      emptyHint: "本次执行没有传入参数"
    },
    {
      id: "variables",
      title: "变量输入",
      icon: Key,
      rows: props.snapshot.variables,
      empty: "无注入变量记录",
      emptyHint: "本次执行没有注入变量"
    }
  ]
    .filter((section) => !props.section || section.id === props.section)
    .map((section) => ({
      ...section,
      overrides: section.rows.filter(isOverridden).length
    }))
)
</script>

<style scoped lang="scss">
.input-snapshot {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  max-height: 100%;
  overflow: auto;
  color: #e2e8f0;
  font-size: 13px;
  line-height: 1.6;
}

section {
  --accent: #818cf8;
  --tint: rgb(129 140 248 / 14%);

  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  box-sizing: border-box;
  min-height: 0;
  max-height: 100%;
  overflow: hidden;
  border: 1px solid #1e293b;
  border-radius: 12px;
  background: #020617;
  box-shadow: inset 0 2px 14px rgb(0 0 0 / 40%);

  &.variables {
    --accent: #2dd4bf;
    --tint: rgb(45 212 191 / 14%);
  }
}

// 单区块展示时与日志、输出面板等高，避免卡片随内容长短忽高忽低。
.input-snapshot.is-single section {
  flex: 1 1 auto;
}

header,
.secret,
summary {
  display: flex;
  align-items: center;
  gap: 6px;
}

header {
  flex-shrink: 0;
  gap: 9px;
  padding: 10px 16px;
  border-bottom: 1px solid rgb(148 163 184 / 14%);
  background: rgb(15 23 42 / 60%);

  > .el-icon {
    width: 26px;
    height: 26px;
    border-radius: 7px;
    color: var(--accent);
    background: var(--tint);
    font-size: 16px;
  }

  h3 {
    margin: 0;
    color: #f1f5f9;
    font-size: 14px;
    font-weight: 600;
  }
}

.count,
.overrides,
.headings,
.secondary,
.name code span {
  color: #64748b;
  font-size: 12px;
}

.count {
  padding: 0 7px;
  border-radius: 10px;
  background: rgb(148 163 184 / 14%);
  font-variant-numeric: tabular-nums;
}

.overrides {
  margin-left: auto;
  color: #fbbf24;
}

.fields {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;

  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-thumb {
    border-radius: 4px;
    background: rgb(148 163 184 / 20%);
  }
}

.columns {
  display: grid;
  grid-template-columns: minmax(0, 32fr) minmax(0, 46fr) minmax(120px, 22fr);
  align-items: center;
  gap: 16px;
  padding: 10px 16px;
  overflow-wrap: anywhere;
}

.headings {
  position: sticky;
  top: 0;
  z-index: 1;
  padding-block: 7px;
  border-bottom: 1px solid rgb(148 163 184 / 14%);
  background: #0b1220;
  font-weight: 500;

  // 来源列内容是带 8px 内边距的胶囊，表头补同样的缩进，文字才与胶囊里的文字左对齐。
  span:last-child {
    padding-left: 8px;
  }
}

.field {
  border-top: 1px solid rgb(148 163 184 / 8%);

  &:hover {
    background: rgb(255 255 255 / 3%);
  }
}

code {
  font: inherit;
  font-family: "Fira Code", "SFMono-Regular", Consolas, monospace;
}

.name {
  display: grid;
  gap: 2px;
  font-weight: 500;

  strong {
    color: #f1f5f9;
  }

  code {
    color: #cbd5e1;
  }
}

.value code {
  color: #e2e8f0;
  white-space: pre-wrap;
}

.secret {
  color: #fbbf24;
  font-size: 12px;

  .el-icon {
    font-size: 14px;
  }
}

.origin {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  font-size: 12px;
}

.source {
  padding: 1px 8px;
  border-radius: 999px;
  background: rgb(148 163 184 / 12%);
  color: #cbd5e1;

  &.muted {
    background: none;
    color: #64748b;
  }
}

.chain-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;

  li {
    padding-left: 8px;
    border-left: 2px solid rgb(148 163 184 / 20%);
    color: #64748b;
    font-size: 12px;
    line-height: 1.5;
  }

  .current {
    border-left-color: var(--accent);
    color: #cbd5e1;
  }
}

summary {
  cursor: pointer;
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }

  .el-icon {
    flex-shrink: 0;
    color: var(--accent);
  }
}

details[open] summary .el-icon {
  transform: rotate(180deg);
}

.long-value:not([open]) code {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

@container (max-width: 510px) {
  .headings {
    display: none;
  }

  .columns.field {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 5px 12px;
    padding: 12px;
  }

  .value {
    grid-row: 2;
    grid-column: 1 / -1;
  }

  .origin {
    align-items: flex-end;
    text-align: right;
  }

  .chain-list li {
    padding-right: 8px;
    padding-left: 0;
    border-right: 2px solid rgb(148 163 184 / 20%);
    border-left: none;
  }

  .chain-list .current {
    border-right-color: var(--accent);
  }
}
</style>
