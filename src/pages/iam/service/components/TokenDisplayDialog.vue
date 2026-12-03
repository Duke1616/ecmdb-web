<template>
  <FormDialog
    v-model="visible"
    :title="isRotation ? '服务通信令牌已轮换' : '服务通信令牌已生成'"
    subtitle="令牌明文仅在此时呈现一次，请立即复制并妥善保管"
    width="540px"
    :header-icon="Key"
    confirm-text="我已妥善保存"
    :show-footer-info="false"
    :show-close="true"
    @confirm="visible = false"
    @cancel="visible = false"
  >
    <div class="token-dialog-body">
      <div class="security-warning-banner">
        <el-icon class="warning-icon"><WarningFilled /></el-icon>
        <span class="warning-text">
          基于安全合规要求，关闭此弹窗后系统将无法再次显示通信令牌明文。如遗失须重新签发轮换。
        </span>
      </div>

      <div class="token-cards">
        <div class="token-row">
          <div class="row-label">接入服务</div>
          <div class="row-value service-name">
            <span>{{ serviceName }}</span>
            <el-tag size="small" type="info" effect="plain" class="mono">{{ serviceCode }}</el-tag>
          </div>
        </div>

        <div class="token-row">
          <div class="row-label">通信令牌 (Service Token)</div>
          <div class="row-value code-box">
            <span class="mono code-text">{{ token }}</span>
            <el-button link type="primary" size="small" class="copy-btn" @click="copyToken">
              <el-icon><CopyDocument /></el-icon>
              复制
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </FormDialog>
</template>

<script setup lang="ts">
import { Key, WarningFilled, CopyDocument } from "@element-plus/icons-vue"
import { FormDialog } from "@@/components/Dialogs"
import { copyToClipboard } from "@@/utils/clipboard"

// NOTE: 该组件为纯 UI 令牌弹窗控制器，由父组件控制显示与关闭
const visible = defineModel<boolean>({ default: false })

const props = defineProps<{
  serviceName: string
  serviceCode: string
  token: string
  isRotation?: boolean
}>()

const copyToken = () => {
  copyToClipboard(props.token, "已复制通信令牌到剪贴板")
}
</script>

<style lang="scss" scoped>
:deep(.form-dialog-footer) {
  .cancel-btn {
    display: none;
  }
}

.token-dialog-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 4px 0 8px 0;
}

.security-warning-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  background: #fffbeb;
  border: 1px solid #fef3c7;
  border-left: 3px solid #f59e0b;
  border-radius: 6px;

  .warning-icon {
    font-size: 15px;
    color: #d97706;
    margin-top: 1px;
    flex-shrink: 0;
  }

  .warning-text {
    font-size: 12px;
    color: #92400e;
    line-height: 1.4;
  }
}

.token-cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.token-row {
  display: flex;
  flex-direction: column;
  gap: 6px;

  .row-label {
    font-size: 12px;
    font-weight: 600;
    color: #475569;
  }

  .service-name {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 600;
    color: #0f172a;
  }

  .code-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    background: #f8fafc;

    .code-text {
      flex: 1;
      min-width: 0;
      word-break: break-all;
      font-size: 13px;
      color: #0f172a;
    }

    .copy-btn {
      flex-shrink: 0;
    }
  }
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
</style>
