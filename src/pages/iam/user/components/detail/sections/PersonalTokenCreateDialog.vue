<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue"
import { ElMessage } from "element-plus"
import { Calendar, Clock } from "@element-plus/icons-vue"
import { FormDialog } from "@@/components/Dialogs"
import { formatTimestamp } from "@@/utils/day"
import { createPersonalTokenApi } from "@/api/iam/user"
import type { PersonalTokenVO } from "@/api/iam/user/type"
import { TOKEN_EXPIRY_PRESETS, resolveTokenExpiresAt, type TokenExpiryPreset } from "../../../utils/personal-token"

// NOTE: 该组件为纯 UI 控制组件，弹窗显隐状态需由父组件统一管理
const visible = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  created: [token: PersonalTokenVO]
}>()

const submitting = ref(false)
const form = reactive<{
  name: string
  preset: TokenExpiryPreset
  customDate: number | null
}>({
  name: "",
  preset: "30d",
  customDate: null
})

const resetForm = () => {
  form.name = ""
  form.preset = "30d"
  form.customDate = null
}

watch(visible, (opened) => {
  if (opened) resetForm()
})

const disablePastDate = (time: Date) => time.getTime() <= Date.now()

/** 实时计算并展示过期时间预览，提升操作确定性 */
const expiryPreviewText = computed(() => {
  if (form.preset === "never") {
    return "该令牌将永久有效，建议定期手动轮换或及时删除不再使用的凭证。"
  }
  if (form.preset === "custom") {
    if (!form.customDate) return "请在下方选择具体的过期日期与时间。"
    return `将于 ${formatTimestamp(Number(form.customDate))} 自动失效`
  }
  const expiresAt = resolveTokenExpiresAt(form.preset, null)
  return `将于 ${formatTimestamp(expiresAt)} 自动失效`
})

/** 提交创建个人访问令牌 */
const handleConfirm = async () => {
  const trimmedName = form.name.trim()
  if (!trimmedName) {
    ElMessage.warning("请输入令牌名称")
    return
  }
  if (form.preset === "custom" && !form.customDate) {
    ElMessage.warning("请选择自定义过期时间")
    return
  }

  submitting.value = true
  try {
    const expiresAt = resolveTokenExpiresAt(form.preset, form.customDate)
    const { data } = await createPersonalTokenApi({
      name: trimmedName,
      expires_at: expiresAt
    })
    ElMessage.success("个人访问令牌创建成功")
    visible.value = false
    if (data) emit("created", data)
  } catch (err) {
    console.error("创建个人访问令牌失败:", err)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <FormDialog
    v-model="visible"
    title="新建个人访问令牌"
    subtitle="生成用于脚本、CI/CD 或外部工具调用当前空间 API 的访问凭证"
    width="560px"
    header-icon="Key"
    confirm-text="生成令牌"
    :confirm-loading="submitting"
    @confirm="handleConfirm"
    @cancel="visible = false"
  >
    <el-form label-position="top" class="token-create-form" @submit.prevent="handleConfirm">
      <el-form-item label="令牌名称" required>
        <el-input
          v-model="form.name"
          size="large"
          placeholder="例如：CI/CD 部署脚本、本地调试 CLI"
          maxlength="64"
          show-word-limit
          clearable
        />
      </el-form-item>

      <el-form-item label="有效期限">
        <div class="expiry-panel">
          <div class="preset-grid" role="radiogroup" aria-label="令牌有效期">
            <button
              v-for="item in TOKEN_EXPIRY_PRESETS"
              :key="item.value"
              type="button"
              class="preset-pill"
              :class="{ 'is-active': form.preset === item.value }"
              @click="form.preset = item.value"
            >
              {{ item.label }}
            </button>
          </div>

          <transition name="el-fade-in-linear">
            <div v-if="form.preset === 'custom'" class="custom-picker-wrap">
              <el-date-picker
                v-model="form.customDate"
                type="datetime"
                size="large"
                placeholder="选择具体过期日期与时间"
                value-format="x"
                :prefix-icon="Calendar"
                :disabled-date="disablePastDate"
                class="custom-date-picker"
              />
            </div>
          </transition>

          <div class="expiry-preview" :class="{ 'is-warning': form.preset === 'never' }">
            <el-icon class="preview-icon"><Clock /></el-icon>
            <span>{{ expiryPreviewText }}</span>
          </div>
        </div>
      </el-form-item>
    </el-form>
  </FormDialog>
</template>

<style lang="scss" scoped>
.token-create-form {
  padding: 4px 2px 2px;

  :deep(.el-form-item) {
    margin-bottom: 20px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  :deep(.el-form-item__label) {
    font-size: 13px;
    font-weight: 700;
    color: #1e293b;
    padding-bottom: 8px;
  }

  :deep(.el-input__wrapper) {
    border-radius: 10px;
    box-shadow: 0 0 0 1px #e2e8f0 inset;
    transition: box-shadow 0.2s ease;

    &:hover {
      box-shadow: 0 0 0 1px #cbd5e1 inset;
    }

    &.is-focus {
      box-shadow: 0 0 0 1.5px #3b82f6 inset;
    }
  }
}

.expiry-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.preset-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  width: 100%;
}

.preset-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  transition: all 0.18s cubic-bezier(0.4, 0, 0.2, 1);

  &:hover {
    background: #f1f5f9;
    border-color: #cbd5e1;
    color: #1e293b;
  }

  &.is-active {
    background: #eff6ff;
    border-color: #3b82f6;
    color: #2563eb;
    box-shadow: 0 2px 8px rgba(59, 130, 246, 0.14);
  }
}

.custom-picker-wrap {
  width: 100%;

  :deep(.custom-date-picker) {
    width: 100%;
  }
}

.expiry-preview {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 12px;
  color: #475569;
  line-height: 1.5;

  .preview-icon {
    flex-shrink: 0;
    font-size: 14px;
    color: #3b82f6;
  }

  &.is-warning {
    background: #fffbeb;
    border-color: #fde68a;
    color: #92400e;

    .preview-icon {
      color: #d97706;
    }
  }
}
</style>
