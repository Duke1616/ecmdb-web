<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import { Close, CopyDocument, Delete, Hide, Plus, QuestionFilled, View, WarningFilled } from "@element-plus/icons-vue"
import PremiumList from "@@/components/PremiumList/index.vue"
import { FormDialog } from "@@/components/Dialogs"
import { useGovernanceActions } from "@/common/composables/useGovernanceActions"
import { formatTimestamp, toMillis } from "@@/utils/day"
import { deletePersonalTokenApi, listPersonalTokensApi, updatePersonalTokenStatusApi } from "@/api/iam/user"
import { PERSONAL_TOKEN_STATUS, type PersonalTokenVO } from "@/api/iam/user/type"
import {
  formatTokenExpiryText,
  getPersonalTokenStateMeta
} from "../../utils/personal-token"
import PersonalTokenCreateDialog from "./sections/PersonalTokenCreateDialog.vue"

const { handleCopy } = useGovernanceActions()

const loading = ref(false)
const createVisible = ref(false)
const usageVisible = ref(false)
const tokens = ref<PersonalTokenVO[]>([])
const searchKeyword = ref("")
const currentPage = ref(1)
const pageSize = 10
const updatingTokenIds = ref<number[]>([])
const createdToken = ref<{ name: string; rawToken: string } | null>(null)
const showRawToken = ref(false)

const curlUsageSnippet = `curl -H "X-Eiam-Token: <YOUR_TOKEN>" https://<HOST>/api/...`

const displayCreatedToken = computed(() => {
  if (!createdToken.value) return ""
  if (showRawToken.value) return createdToken.value.rawToken
  return "eiam_pat_****************************************"
})

const filteredTokens = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase()
  if (!kw) return tokens.value
  return tokens.value.filter((item) => item.name.toLowerCase().includes(kw))
})

const pagedTokens = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredTokens.value.slice(start, start + pageSize)
})

const isTokenUpdating = (id: number) => updatingTokenIds.value.includes(id)

/** 获取当前用户的个人访问令牌列表 */
const fetchTokens = async () => {
  loading.value = true
  try {
    const { data } = await listPersonalTokensApi()
    tokens.value = data || []
    const maxPage = Math.max(1, Math.ceil(filteredTokens.value.length / pageSize))
    if (currentPage.value > maxPage) {
      currentPage.value = maxPage
    }
  } catch (err) {
    console.error("获取个人访问令牌列表失败:", err)
  } finally {
    loading.value = false
  }
}

const handleSearch = (keyword: string) => {
  searchKeyword.value = keyword
  currentPage.value = 1
}

const handlePageChange = (page: number) => {
  currentPage.value = page
}

const handleTokenCreated = async (token: PersonalTokenVO) => {
  if (token.raw_token) {
    createdToken.value = {
      name: token.name,
      rawToken: token.raw_token
    }
    showRawToken.value = false
  }
  currentPage.value = 1
  await fetchTokens()
}

/** 切换令牌启用 / 禁用状态 */
const handleToggleStatus = async (token: PersonalTokenVO, enabled: boolean) => {
  if (isTokenUpdating(token.id)) return
  const nextStatus = enabled ? PERSONAL_TOKEN_STATUS.ACTIVE : PERSONAL_TOKEN_STATUS.DISABLED
  updatingTokenIds.value.push(token.id)
  try {
    await updatePersonalTokenStatusApi({
      id: token.id,
      status: nextStatus
    })
    ElMessage.success(enabled ? "令牌已启用" : "令牌已禁用")
    await fetchTokens()
  } catch (err) {
    console.error("更新个人访问令牌状态失败:", err)
  } finally {
    updatingTokenIds.value = updatingTokenIds.value.filter((id) => id !== token.id)
  }
}

/** 删除个人访问令牌 */
const handleDeleteToken = async (token: PersonalTokenVO) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除令牌「${token.name}」吗？删除后使用该令牌的脚本或服务将立即失去访问权限。`,
      "删除个人访问令牌",
      {
        confirmButtonText: "确定删除",
        cancelButtonText: "取消",
        type: "warning"
      }
    )

    loading.value = true
    await deletePersonalTokenApi(token.id)
    if (createdToken.value?.name === token.name) {
      createdToken.value = null
    }
    ElMessage.success("令牌已删除")
    await fetchTokens()
  } catch (err) {
    if (err !== "cancel") console.error("删除个人访问令牌失败:", err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchTokens()
})
</script>

<template>
  <div class="personal-token-panel">
    <!-- 创建成功后的唯一一次明文展示横幅 -->
    <div v-if="createdToken" class="raw-token-banner">
      <div class="banner-header">
        <div class="banner-title-group">
          <el-icon class="banner-icon"><WarningFilled /></el-icon>
          <span class="banner-title">令牌「{{ createdToken.name }}」已生成，请立即复制保存</span>
        </div>
        <el-button link :icon="Close" class="banner-close" @click="createdToken = null" />
      </div>
      <p class="banner-tip">出于安全考虑，完整令牌仅在创建时展示一次，关闭此提示或离开页面后将无法再次查看。</p>
      <div class="raw-token-box">
        <code class="raw-token-code" :class="{ 'is-masked': !showRawToken }">{{ displayCreatedToken }}</code>
        <div class="raw-token-actions">
          <el-tooltip :content="showRawToken ? '隐藏令牌' : '显示明文'" placement="top">
            <el-button
              link
              :icon="showRawToken ? Hide : View"
              class="toggle-eye-btn"
              @click="showRawToken = !showRawToken"
            />
          </el-tooltip>
          <el-button
            type="primary"
            size="small"
            :icon="CopyDocument"
            @click="handleCopy(createdToken.rawToken, '个人访问令牌')"
          >
            复制令牌
          </el-button>
        </div>
      </div>
    </div>

    <PremiumList
      title="个人访问令牌列表"
      search-placeholder="搜索令牌名称..."
      :data="pagedTokens"
      :total="filteredTokens.length"
      :loading="loading"
      :current-page="currentPage"
      :page-size="pageSize"
      :show-search="true"
      indicator-color="#3b82f6"
      row-key="id"
      @page-change="handlePageChange"
      @search="handleSearch"
    >
      <template #header-actions>
        <el-button class="usage-trigger-btn" @click="usageVisible = true">
          <el-icon><QuestionFilled /></el-icon>
          <span>调用方式</span>
        </el-button>

        <el-button class="u-gov-btn" @click="createVisible = true">
          <el-icon><Plus /></el-icon>
          <span>新建令牌</span>
        </el-button>
      </template>

      <template #column-header>
        <div class="token-table-grid is-header u-gov-label">
          <span>令牌名称</span>
          <span>状态</span>
          <span>有效期至</span>
          <span>创建时间</span>
          <span class="align-center">操作</span>
        </div>
      </template>

      <template #item="{ item: row }">
        <div class="token-table-grid is-row">
          <div class="cell-token-name">
            <span class="token-name">{{ row.name }}</span>
          </div>

          <div class="cell-status">
            <el-tag size="small" effect="light" :type="getPersonalTokenStateMeta(row).tagType">
              {{ getPersonalTokenStateMeta(row).label }}
            </el-tag>
          </div>

          <div class="cell-time">
            <span class="time-text">{{ formatTokenExpiryText(row.expires_at) }}</span>
          </div>

          <div class="cell-time">
            <span class="time-text">{{ row.ctime ? formatTimestamp(toMillis(row.ctime)) : "—" }}</span>
          </div>

          <div class="cell-actions">
            <el-switch
              :model-value="getPersonalTokenStateMeta(row).isActive"
              size="small"
              :disabled="getPersonalTokenStateMeta(row).isExpired || isTokenUpdating(row.id)"
              :loading="isTokenUpdating(row.id)"
              inline-prompt
              active-text="启用"
              inactive-text="禁用"
              @change="(val) => handleToggleStatus(row, Boolean(val))"
            />
            <el-button type="danger" link size="small" class="delete-btn" @click.stop="handleDeleteToken(row)">
              <el-icon><Delete /></el-icon>
              <span>删除</span>
            </el-button>
          </div>
        </div>
      </template>
    </PremiumList>

    <PersonalTokenCreateDialog v-model="createVisible" @created="handleTokenCreated" />

    <FormDialog
      v-model="usageVisible"
      title="Personal Token 调用方式"
      subtitle="在自动化脚本、CI/CD 或外部工具中通过请求头携带个人访问令牌进行鉴权"
      width="560px"
      header-icon="Document"
      :show-footer="false"
      @cancel="usageVisible = false"
    >
      <div class="usage-dialog-body">
        <div class="usage-section">
          <div class="usage-section-label">请求头格式</div>
          <div class="usage-header-card">
            <code class="usage-header-code">X-Eiam-Token: eiam_pat_xxx</code>
            <span class="usage-header-note">支持可选 <code>Bearer </code> 前缀</span>
          </div>
        </div>

        <div class="usage-section">
          <div class="usage-section-header">
            <span class="usage-section-label">cURL 示例</span>
            <el-button link type="primary" :icon="CopyDocument" @click="handleCopy(curlUsageSnippet, '调用示例')">
              复制命令
            </el-button>
          </div>
          <pre class="usage-code-block"><code>{{ curlUsageSnippet }}</code></pre>
        </div>
      </div>
    </FormDialog>
  </div>
</template>

<style lang="scss" scoped>
.personal-token-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.raw-token-banner {
  padding: 14px 16px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 10px;

  .banner-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
  }

  .banner-title-group {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .banner-icon {
    font-size: 16px;
    color: #16a34a;
  }

  .banner-title {
    font-size: 13px;
    font-weight: 700;
    color: #14532d;
  }

  .banner-close {
    color: #64748b;
  }

  .banner-tip {
    margin: 0 0 10px;
    font-size: 12px;
    color: #166534;
    line-height: 1.5;
  }

  .raw-token-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 12px;
    background: #ffffff;
    border: 1px solid #dcfce7;
    border-radius: 8px;
  }

  .raw-token-code {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    color: #0f172a;
    user-select: all;

    &.is-masked {
      color: #64748b;
      letter-spacing: 0.5px;
      user-select: none;
    }
  }

  .raw-token-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .toggle-eye-btn {
    color: #64748b;
    font-size: 16px;

    &:hover {
      color: #0f172a;
    }
  }
}

.token-table-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  align-items: center;
  gap: 24px;
  width: 100%;
  text-align: left;

  &.is-header {
    padding: 0;
  }

  &.is-row {
    min-height: 56px;
    padding: 0;
  }
}

.align-center {
  text-align: center;
}

.cell-token-name {
  display: flex;
  align-items: center;
  min-width: 0;

  .token-name {
    font-size: 14px;
    font-weight: 600;
    color: #1e293b;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.cell-status {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.cell-time {
  .time-text {
    font-size: 13px;
    color: #64748b;
    font-variant-numeric: tabular-nums;
  }
}

.cell-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;

  .delete-btn {
    font-size: 12px;
    font-weight: 600;
  }
}

.usage-trigger-btn {
  height: 36px;
  padding: 0 14px;
  border-radius: 8px;
  border-color: #e2e8f0;
  color: #475569;
  font-size: 13px;
  font-weight: 600;
  background: #ffffff;

  &:hover {
    border-color: #cbd5e1;
    color: #1e293b;
    background: #f8fafc;
  }
}

.usage-dialog-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 4px 2px;
}

.usage-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.usage-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.usage-section-label {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
}

.usage-header-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.usage-header-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 13px;
  font-weight: 600;
  color: #2563eb;
}

.usage-header-note {
  font-size: 12px;
  color: #64748b;

  code {
    padding: 1px 5px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }
}

.usage-code-block {
  margin: 0;
  padding: 12px 14px;
  background: #0f172a;
  border-radius: 10px;
  overflow-x: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  color: #e2e8f0;
}
</style>
