import { ref, computed } from "vue"
import { listUsersApi, batchDeleteUsersApi } from "@/api/iam/user"
import type { User, ListUserRequest } from "@/api/iam/user/type"
import { useListManager } from "@/common/composables/useListManager"
import { useSelectionAction } from "@/common/composables/useSelectionAction"
import { canPurge, useUserLifecycle } from "./useUserLifecycle"

export function useUserList() {
  // 使用通用列表管理器
  const {
    list: users,
    total,
    loading,
    pagination,
    query,
    fetchList: loadData,
    handlePageChange: handleCurrentChange,
    handleSizeChange,
    handleSearch: handleRefresh
  } = useListManager<User, ListUserRequest>({
    fetchApi: listUsersApi,
    listKey: "users",
    initialQuery: { keyword: "", offset: 0, limit: 10 }
  })

  // 交互与动作管理器
  const { selectedRows, handleSelectionChange, runSelectionAction } = useSelectionAction<User>()
  const { handleDisable, handleEnable, handlePurge } = useUserLifecycle(loadData)
  const formVisible = ref(false)
  const currentEditId = ref<number | null>(null)

  const handleBatchPurge = () => {
    runSelectionAction({
      title: "批量注销确认",
      emptyMsg: "没有可注销的主体：仅已停用或注销中的账号允许注销",
      // 后端会逐条拒绝未停用主体，提交前先过滤，避免整批失败
      getItems: (rows) => rows.filter((row) => canPurge(row.status)),
      message: (items) => {
        const skipped = selectedRows.value.length - items.length
        return `将永久注销 ${items.length} 个主体${skipped ? `，已忽略 ${skipped} 个未停用主体` : ""}，关联的角色、策略、租户与令牌一并清除，不可恢复。`
      },
      api: (items) => batchDeleteUsersApi({ ids: items.map((r) => r.id) }),
      onSuccess: loadData,
      successMsg: "选中的主体已注销"
    })
  }

  const handleCreate = () => {
    currentEditId.value = null
    formVisible.value = true
  }

  const handleEdit = (row: User) => {
    currentEditId.value = row.id
    formVisible.value = true
  }

  const handleFormSuccess = () => {
    formVisible.value = false
    loadData()
  }

  return {
    users,
    total,
    currentPage: computed(() => pagination.currentPage),
    pageSize: computed(() => pagination.pageSize),
    query,
    loading,
    formVisible,
    currentEditId,
    loadData,
    handleRefresh,
    handleCreate,
    handleEdit,
    handleDisable,
    handleEnable,
    handlePurge,
    handleBatchPurge,
    selectedRows,
    handleSelectionChange,
    handleFormSuccess,
    handleSizeChange,
    handleCurrentChange
  }
}
