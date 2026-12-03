<template>
  <Drawer
    v-model="visible"
    :title="isEdit ? '编辑外部服务' : '新增外部服务'"
    :subtitle="isEdit ? '更新外部接入服务的显示名称与描述信息' : '注册新的外部接入服务，支持同步签发通信凭证'"
    size="520px"
    :header-icon="Connection"
    :confirm-loading="saving"
    @confirm="handleSubmit"
    @cancel="visible = false"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-position="top"
      class="service-form"
      :validate-on-rule-change="false"
    >
      <el-form-item label="服务标识" prop="code">
        <el-input
          v-model="formData.code"
          placeholder="请输入服务标识，如 billing / crm-gateway"
          :disabled="isEdit"
          maxlength="64"
          show-word-limit
        />
        <div class="field-hint">
          {{ isEdit ? "服务标识作为全局唯一编码，创建后不可修改。" : "仅支持小写字母、数字、中划线(-)和下划线(_)。" }}
        </div>
      </el-form-item>

      <el-form-item label="服务名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入服务名称，如 计费中心" maxlength="64" show-word-limit />
      </el-form-item>

      <el-form-item label="服务描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入服务用途、负责人或接入说明（可选）"
          maxlength="256"
          show-word-limit
        />
      </el-form-item>

      <el-form-item v-if="!isEdit" label="通信凭证签发">
        <div class="token-switch-card">
          <div class="switch-text">
            <div class="switch-title">创建时立即签发通信令牌</div>
            <div class="switch-desc">勾选后将同步生成 eiam_sct_... 专属凭证并弹窗展示一次</div>
          </div>
          <el-switch v-model="formData.issue_token" />
        </div>
      </el-form-item>
    </el-form>
  </Drawer>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from "vue"
import { ElMessage, type FormInstance, type FormRules } from "element-plus"
import { Connection } from "@element-plus/icons-vue"
import { Drawer } from "@@/components/Dialogs"
import { createServiceApi, updateServiceApi } from "@/api/iam/service"
import type { ServiceItem, CreateServiceResp } from "@/api/iam/service/type"

// NOTE: 抽屉显隐状态由父组件列表页统一控制
const visible = defineModel<boolean>({ default: false })

const props = defineProps<{
  service: ServiceItem | null
}>()

const emit = defineEmits<{
  (e: "success", result?: CreateServiceResp): void
}>()

const formRef = ref<FormInstance>()
const saving = ref(false)

const isEdit = computed(() => Boolean(props.service))

const formData = reactive({
  code: "",
  name: "",
  description: "",
  issue_token: true
})

const formRules: FormRules = {
  code: [
    { required: true, message: "请输入服务标识", trigger: "blur" },
    {
      pattern: /^[a-z][a-z0-9_-]*$/,
      message: "须以小写字母开头，仅包含小写字母、数字、中划线和下划线",
      trigger: "blur"
    }
  ],
  name: [{ required: true, message: "请输入服务名称", trigger: "blur" }]
}

watch(
  visible,
  (isOpen) => {
    if (!isOpen) return
    formRef.value?.clearValidate()
    if (props.service) {
      formData.code = props.service.code
      formData.name = props.service.name
      formData.description = props.service.description || ""
      formData.issue_token = false
    } else {
      formData.code = ""
      formData.name = ""
      formData.description = ""
      formData.issue_token = true
    }
  },
  { immediate: true }
)

const handleSubmit = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    if (isEdit.value) {
      await updateServiceApi({
        code: formData.code,
        name: formData.name.trim(),
        description: formData.description.trim()
      })
      ElMessage.success("外部服务已更新")
      emit("success")
    } else {
      const res = await createServiceApi({
        code: formData.code.trim(),
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        issue_token: formData.issue_token
      })
      ElMessage.success("外部服务已创建")
      emit("success", res.data)
    }
  } catch (err: any) {
    ElMessage.error(err?.message || (isEdit.value ? "更新外部服务失败" : "创建外部服务失败"))
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.service-form {
  padding: 16px 24px;
}

.field-hint {
  margin-top: 6px;
  font-size: 12px;
  color: #64748b;
  line-height: 1.4;
}

.token-switch-card {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;

  .switch-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .switch-title {
    font-size: 13px;
    font-weight: 600;
    color: #1e293b;
  }

  .switch-desc {
    font-size: 12px;
    color: #64748b;
  }
}
</style>
