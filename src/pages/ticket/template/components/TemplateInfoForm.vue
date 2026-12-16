<template>
  <div class="info-container">
    <div class="info-content">
      <el-form
        ref="formRef"
        :model="localFormData"
        :rules="formRules"
        label-position="top"
        class="form-card"
        @submit.prevent="handleFormNext"
      >
        <FormSection title="模板标识" description="为您的模板设置名称和基本信息">
          <template #icon>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
              />
            </svg>
          </template>

          <div class="form-grid">
            <div class="form-column">
              <div class="form-field">
                <div class="field-label">
                  <span class="label-text">模板名称</span>
                  <span class="required">*</span>
                </div>
                <div class="input-container">
                  <el-form-item prop="name" class="no-margin">
                    <el-input
                      v-model="localFormData.name"
                      @input="updateFormData"
                      placeholder="请输入模板名称，如：用户注册表单"
                      size="large"
                    />
                  </el-form-item>
                </div>
              </div>

              <div class="form-field">
                <div class="field-label">
                  <span class="label-text">模板标识</span>
                  <span v-if="!localFormData.id" class="required">*</span>
                </div>
                <div class="input-container">
                  <el-form-item prop="key" class="no-margin">
                    <el-input
                      v-model="localFormData.key"
                      :disabled="isKeyLocked"
                      @input="updateFormData"
                      placeholder="如 ecs-apply"
                      size="large"
                    />
                  </el-form-item>
                </div>
              </div>
            </div>

            <div class="form-column">
              <div class="form-field">
                <div class="field-label">
                  <span class="label-text">所属分组</span>
                  <span class="required">*</span>
                </div>
                <div class="input-container">
                  <el-form-item prop="group_id" class="no-margin">
                    <el-select
                      v-model="localFormData.group_id"
                      @change="updateFormData"
                      placeholder="请选择分组"
                      size="large"
                    >
                      <el-option v-for="item in templateGroupsData" :key="item.id" :label="item.name" :value="item.id" />
                    </el-select>
                  </el-form-item>
                </div>
              </div>

              <div class="form-field">
                <div class="field-label">
                  <span class="label-text">人工提单模式</span>
                </div>
                <div class="input-container">
                  <el-form-item prop="manual_submit_mode" class="no-margin">
                    <el-select
                      v-model="localFormData.manual_submit_mode"
                      size="large"
                      aria-label="人工提单模式"
                      @change="updateFormData"
                    >
                      <el-option label="允许人工提单" value="catalog" />
                      <el-option label="禁止人工提单" value="disabled" />
                    </el-select>
                  </el-form-item>
                </div>
              </div>
            </div>
          </div>
        </FormSection>

        <FormSection title="关联配置" description="设置模板关联的流程和图标">
          <template #icon>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
              />
            </svg>
          </template>

          <div class="form-grid">
            <div class="form-field">
              <div class="field-label">
                <span class="label-text">关联流程</span>
                <span class="required">*</span>
              </div>
              <div class="input-container">
                <el-form-item prop="workflow_id" class="no-margin">
                  <WorkflowPicker
                    v-model="localFormData.workflow_id"
                    @update:model-value="updateFormData"
                    placeholder="请选择流程"
                    size="large"
                  />
                </el-form-item>
              </div>
            </div>

            <div class="form-field">
              <div class="field-label">
                <span class="label-text">应用图标</span>
                <span class="required">*</span>
              </div>
              <div class="input-container">
                <el-form-item prop="icon" class="no-margin">
                  <AppIconPicker v-model="localFormData.icon" class="icon-picker" @change="updateFormData" />
                </el-form-item>
              </div>
            </div>
          </div>
        </FormSection>

        <FormSection title="模板描述" description="详细描述模板的目的和功能">
          <template #icon>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </template>

          <div class="form-field full-width">
            <div class="field-label">
              <span class="label-text">模板说明</span>
            </div>
            <div class="input-container">
              <el-form-item prop="desc" class="no-margin">
                <el-input
                  v-model="localFormData.desc"
                  type="textarea"
                  @input="updateFormData"
                  placeholder="请详细描述此模板的目的、适用场景、预期效果等信息..."
                  :rows="6"
                  class="modern-textarea"
                  size="large"
                />
              </el-form-item>
              <div class="input-hint">清晰的描述有助于团队成员理解和执行模板</div>
            </div>
          </div>
        </FormSection>
      </el-form>
    </div>

    <!-- 操作按钮 -->
    <FormActions @next="handleFormNext" @cancel="close" :show-previous="false" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { ElMessage } from "element-plus"
import type { FormInstance, FormRules } from "element-plus"
import AppIconPicker from "@/common/components/AppIconPicker/index.vue"
import FormActions from "@/common/components/FormActions/index.vue"
import FormSection from "@@/components/FormSection/index.vue"
import WorkflowPicker from "./WorkflowPicker.vue"
import { createDefaultTemplateFormData, createTemplateKeyValidator } from "../types"
import { useTemplateOptions } from "../composables/useTemplateOptions"
import type { TemplateFormData } from "../types"

const props = defineProps<{
  formData: TemplateFormData
}>()

const emit = defineEmits<{
  (event: "next"): void
  (event: "close"): void
  (event: "update:formData", data: TemplateFormData): void
}>()

const formRef = ref<FormInstance | null>(null)
const localFormData = ref<TemplateFormData>(createDefaultTemplateFormData())
// 记录打开编辑时的服务端初始 key，避免用户在首次补填过程中触发锁定
const initialKey = ref("")
const lastTemplateId = ref<number | undefined>(undefined)
const isKeyLocked = computed(() => Boolean(localFormData.value.id && initialKey.value))

const formRules: FormRules = {
  key: [{ validator: createTemplateKeyValidator(() => localFormData.value.id), trigger: "blur" }],
  name: [
    { required: true, message: "请输入模板名称", trigger: "blur" },
    { min: 2, max: 50, message: "名称长度在 2 到 50 个字符", trigger: "blur" }
  ],
  group_id: [{ required: true, message: "请选择所属分组", trigger: "change" }],
  workflow_id: [{ required: true, message: "请选择关联流程", trigger: "change" }],
  icon: [{ required: true, message: "请选择应用图标", trigger: "change" }]
}

const syncFormData = (data: TemplateFormData) => {
  if (data.id !== lastTemplateId.value) {
    lastTemplateId.value = data.id
    initialKey.value = data.key ?? ""
  }
  localFormData.value = {
    ...createDefaultTemplateFormData(),
    ...data
  }
}

const updateFormData = () => {
  emit("update:formData", localFormData.value)
}

const handleFormNext = () => {
  if (!formRef.value) return

  formRef.value.validate((valid) => {
    if (valid) {
      updateFormData()
      emit("next")
    } else {
      ElMessage.warning("请完善必填项")
    }
  })
}

const { templateGroupsData } = useTemplateOptions()

const close = () => {
  emit("close")
}

watch(
  () => props.formData,
  (newFormData) => {
    syncFormData(newFormData)
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
.info-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  min-height: 500px;
}

// 信息内容
.info-content {
  flex: 1;
  padding: 0px 32px;
  overflow-y: auto;

  .form-card {
    background: white;
    border-radius: 12px;
    box-shadow:
      0 4px 6px -1px rgba(0, 0, 0, 0.1),
      0 2px 4px -1px rgba(0, 0, 0, 0.06);
    overflow: hidden;
    max-width: 800px;
    margin: 0 auto;
  }
}

// 表单网格
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}

.form-column {
  display: grid;
  align-content: start;
  gap: inherit;
  min-width: 0;
}

// 表单字段
.form-field {
  &.full-width {
    grid-column: 1 / -1;
  }

  .field-label {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 20px;
    margin-bottom: 10px;

    .label-text {
      font-size: 13px;
      font-weight: 600;
      color: #374151;
    }

    .required {
      color: #ef4444;
      font-weight: 600;
    }
  }

  .input-container {
    .input-hint {
      margin-top: 6px;
      font-size: 11px;
      color: #6b7280;
      line-height: 1.4;
    }
  }
}

.icon-picker {
  width: 100%;
}

// 响应式设计
@media (max-width: 768px) {
  .info-content {
    padding: 16px;
  }

  .form-card {
    border-radius: 12px;
  }

  .form-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}

@media (max-width: 480px) {
  .info-content {
    padding: 12px;
  }
}

// 消除 el-form-item 默认的 margin-bottom，避免在 FormSection 底部多出一截空白
:deep(.no-margin) {
  margin-bottom: 0;

  .el-form-item__content {
    margin-left: 0 !important;
  }
}
</style>
