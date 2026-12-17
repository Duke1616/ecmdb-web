<template>
  <div v-loading="loading" class="input-panel">
    <el-alert v-if="error" :title="error" type="error" :closable="false" />
    <ExecutionInput
      v-else-if="snapshot"
      :key="section"
      :snapshot="snapshot"
      :section="section"
      :labels="section === 'parameters' ? parameterLabels : undefined"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue"
import ExecutionInput from "@@/components/ExecutionInput/index.vue"
import type { ExecutionInputSnapshot } from "@@/types/executionInput"
import { getExecutionParametersApi, getTaskDetailApi } from "@/api/task/manager"
import type { ExecutionParameterVO } from "@/api/task/manager/type"
import { listAllResourcesApi } from "@/api/task/resource"

const props = defineProps<{
  executionId: number
  taskId?: number | null
  section: keyof ExecutionInputSnapshot
}>()

const loading = ref(false)
const error = ref("")
const snapshot = ref<ExecutionInputSnapshot>()
const parameterLabels = ref<Record<string, string>>({})

const loadParameterLabels = async (taskId: number) => {
  try {
    const [{ data: task }, resources] = await Promise.all([getTaskDetailApi(taskId), listAllResourcesApi()])
    if (!task.grpc_config) return

    const handler = resources
      .find((resource) => resource.name === task.grpc_config?.service_name)
      ?.handlers.find((item) => item.name === task.grpc_config?.handler_name)
    parameterLabels.value = Object.fromEntries(
      (handler?.metadata ?? [])
        .filter((parameter) => parameter.desc?.trim())
        .map((parameter) => [parameter.key, parameter.desc.trim()])
    )
  } catch {
    // 参数名称只是展示增强，元数据不可用时保留机器键名，不影响快照本身。
  }
}

// 旧接口将已脱敏的变量序列化在参数列表里。
function legacySnapshot(rows: ExecutionParameterVO[]): ExecutionInputSnapshot {
  const input: ExecutionInputSnapshot = { parameters: [], variables: [] }
  for (const row of rows) {
    if (row.key === "variables" || row.key === "vars") {
      input.variables.push({ key: row.key === "vars" ? "剧本变量" : "环境变量", value: row.value })
    } else {
      input.parameters.push({ key: row.key, value: row.value, source: row.source_label || row.source })
    }
  }
  return input
}

onMounted(async () => {
  loading.value = true
  try {
    const { data } = await getExecutionParametersApi(props.executionId)
    snapshot.value = data.input ?? legacySnapshot(data.parameters ?? [])
    if (props.taskId) void loadParameterLabels(props.taskId)
  } catch (err) {
    error.value = err instanceof Error ? err.message : "加载执行输入失败"
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.input-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.input-panel > .input-snapshot {
  flex: 1;
  min-height: 0;
}
</style>
