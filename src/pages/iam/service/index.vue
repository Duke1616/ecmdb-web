<template>
  <ProGovernanceLayout
    title="服务接入管理"
    subtitle="管理核心平台内置服务与外部接入服务的目录及通信凭证"
    search-placeholder="搜索服务名称、Code 或描述..."
    v-model:keyword="keyword"
    :primary-action="{ label: '新增外部服务' }"
    @search="fetchServices"
    @refresh="fetchServices"
    @primary-action="handleCreate"
  >
    <div class="service-tabs-wrapper">
      <GovernanceTabs v-model="activeTab">
      <el-tab-pane :label="`外部接入服务 (${externalServices.length})`" name="external">
        <DataTable
          :loading="loading"
          :data="filteredExternalServices"
          :columns="externalColumns"
          :show-pagination="false"
          :action-column-width="224"
          action-column-fixed="right"
        >
          <template #service_info="{ row }">
            <AssetIdentityCell :title="row.name" :sub-title="row.code" centered />
          </template>

          <template #category>
            <el-tag size="small" type="success" effect="light">外部接入</el-tag>
          </template>

          <template #description="{ row }">
            <span class="desc-text">{{ row.description || "--" }}</span>
          </template>

          <template #utime="{ row }">
            <span class="time-text">{{ formatTimestamp(row.utime || row.ctime) }}</span>
          </template>

          <template #actions="{ row }">
            <OperateBtn
              :items="externalOperateItems"
              :operate-item="row"
              :max-length="3"
              @route-event="handleOperate"
            />
          </template>
        </DataTable>
      </el-tab-pane>

      <el-tab-pane :label="`核心平台服务 (${platformServices.length})`" name="platform">
        <DataTable :loading="loading" :data="filteredPlatformServices" :columns="platformColumns" :show-pagination="false">
          <template #service_info="{ row }">
            <AssetIdentityCell :title="row.name" :sub-title="row.code" centered />
          </template>

          <template #category>
            <el-tag size="small" type="primary" effect="light">平台内置</el-tag>
          </template>

          <template #description="{ row }">
            <span class="desc-text">{{ row.description || "--" }}</span>
          </template>

          <template #utime="{ row }">
            <span class="time-text">{{ formatTimestamp(row.utime || row.ctime) }}</span>
          </template>
        </DataTable>
      </el-tab-pane>
    </GovernanceTabs>
    </div>

    <!-- 外部服务新增 / 编辑抽屉 -->
    <ServiceDrawer v-model="drawerVisible" :service="editingService" @success="handleFormSuccess" />

    <!-- 通信令牌一次性安全呈现弹窗 -->
    <TokenDisplayDialog v-model="tokenDialogVisible" v-bind="tokenInfo" />
  </ProGovernanceLayout>
</template>

<script setup lang="ts">
import { Edit, Delete, Key } from "@element-plus/icons-vue"
import ProGovernanceLayout from "@/common/components/ProGovernancePage/ProGovernanceLayout.vue"
import GovernanceTabs from "@/common/components/Governance/GovernanceTabs.vue"
import DataTable from "@@/components/DataTable/index.vue"
import AssetIdentityCell from "@@/components/AssetIdentityCell/index.vue"
import OperateBtn from "@@/components/OperateBtn/index.vue"
import ServiceDrawer from "./components/ServiceDrawer.vue"
import TokenDisplayDialog from "./components/TokenDisplayDialog.vue"
import { useServiceList } from "./composables/useServiceList"
import type { Column } from "@@/components/DataTable/types"
import type { ServiceItem } from "@/api/iam/service/type"

const {
  activeTab,
  keyword,
  loading,
  externalServices,
  platformServices,
  filteredExternalServices,
  filteredPlatformServices,
  drawerVisible,
  editingService,
  tokenDialogVisible,
  tokenInfo,
  fetchServices,
  handleCreate,
  handleEdit,
  handleDelete,
  handleIssueToken,
  handleFormSuccess
} = useServiceList()

const externalOperateItems = [
  { name: "编辑", code: "edit", type: "primary" as const, icon: Edit },
  {
    name: "签发令牌",
    code: "issue_token",
    type: "warning" as const,
    icon: Key
  },
  { name: "删除", code: "delete", type: "danger" as const, icon: Delete }
]

const handleOperate = (row: ServiceItem, code: string) => {
  if (code === "edit") handleEdit(row)
  if (code === "issue_token") handleIssueToken(row)
  if (code === "delete") handleDelete(row)
}

const formatTimestamp = (ts?: number) => {
  if (!ts) return "--"
  const ms = ts > 1e12 ? ts : ts * 1000
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return "--"
  return date.toLocaleString("zh-CN", { hour12: false })
}

const baseColumns: Column[] = [
  { label: "服务信息", prop: "name", slot: "service_info", minWidth: 220, align: "center" },
  { label: "服务分类", prop: "category", slot: "category", minWidth: 120, align: "center" },
  { label: "描述", prop: "description", slot: "description", minWidth: 260, align: "center" },
  { label: "更新时间", prop: "utime", slot: "utime", minWidth: 180, align: "center" }
]

const externalColumns: Column[] = [...baseColumns]
const platformColumns: Column[] = [...baseColumns]
</script>

<style lang="scss" scoped>
.service-tabs-wrapper {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;

  :deep(.governance-tabs-card) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding-bottom: 16px;
  }

  :deep(.governance-raw-tabs) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  :deep(.el-tabs__item:focus-visible) {
    outline: none;
    box-shadow: none;
  }

  :deep(.el-tabs__content) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  :deep(.el-tab-pane) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
}

.desc-text {
  color: #475569;
  font-size: 13px;
}

.time-text {
  color: #64748b;
  font-size: 12px;
}
</style>
