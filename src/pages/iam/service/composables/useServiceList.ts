import { ref, computed, onMounted } from "vue"
import { ElMessageBox, ElMessage } from "element-plus"
import { listServicesApi, deleteServiceApi, issueServiceTokenApi } from "@/api/iam/service"
import type { ServiceItem, CreateServiceResp } from "@/api/iam/service/type"

export type ServiceTabKey = "external" | "platform"

/**
 * 服务接入管理列表与操作状态逻辑
 */
export function useServiceList() {
  const activeTab = ref<ServiceTabKey>("external")
  const keyword = ref("")
  const loading = ref(false)
  const services = ref<ServiceItem[]>([])

  // 表单抽屉状态
  const drawerVisible = ref(false)
  const editingService = ref<ServiceItem | null>(null)

  // Token 一次性展示弹窗状态
  const tokenDialogVisible = ref(false)
  const tokenInfo = ref<{
    serviceName: string
    serviceCode: string
    token: string
    isRotation: boolean
  }>({
    serviceName: "",
    serviceCode: "",
    token: "",
    isRotation: false
  })

  /** 拉取全量服务目录 */
  const fetchServices = async () => {
    loading.value = true
    try {
      const res = await listServicesApi()
      const rawData = res.data as
        | ServiceItem[]
        | { services?: ServiceItem[]; list?: ServiceItem[]; items?: ServiceItem[]; [key: string]: unknown }
      if (Array.isArray(rawData)) {
        services.value = rawData
      } else if (rawData && typeof rawData === "object") {
        const list =
          rawData.services ??
          rawData.list ??
          rawData.items ??
          (Object.values(rawData).find((v) => Array.isArray(v)) as ServiceItem[] | undefined)
        services.value = Array.isArray(list) ? list : []
      } else {
        services.value = []
      }
    } catch (err: any) {
      ElMessage.error(err?.message || "获取服务列表失败")
    } finally {
      loading.value = false
    }
  }

  onMounted(() => {
    fetchServices()
  })

  const externalServices = computed(() => services.value.filter((item) => item.category === "external"))
  const platformServices = computed(() => services.value.filter((item) => item.category !== "external"))

  const filterByKeyword = (list: ServiceItem[]) => {
    const q = keyword.value.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q)
    )
  }

  const filteredExternalServices = computed(() => filterByKeyword(externalServices.value))
  const filteredPlatformServices = computed(() => filterByKeyword(platformServices.value))

  /** 打开新建外部服务抽屉 */
  const handleCreate = () => {
    editingService.value = null
    drawerVisible.value = true
  }

  /** 打开编辑外部服务抽屉 */
  const handleEdit = (row: ServiceItem) => {
    if (row.category === "platform") return
    editingService.value = row
    drawerVisible.value = true
  }

  /** 删除外部服务（二次确认，提示同步清理关联权限资产） */
  const handleDelete = (row: ServiceItem) => {
    if (row.category === "platform") return
    ElMessageBox.confirm(
      `确定要删除外部服务「${row.name} (${row.code})」吗？删除后系统将同步清理该服务关联的所有权限定义与 API 资产，且不可恢复。`,
      "高危操作：删除外部服务",
      {
        confirmButtonText: "确认删除",
        cancelButtonText: "取消",
        type: "warning",
        confirmButtonClass: "el-button--danger"
      }
    )
      .then(async () => {
        try {
          await deleteServiceApi(row.code)
          ElMessage.success("外部服务已删除")
          await fetchServices()
        } catch (err: any) {
          ElMessage.error(err?.message || "删除外部服务失败")
        }
      })
      .catch(() => {})
  }

  /** 签发/轮换外部服务通信 Token */
  const handleIssueToken = (row: ServiceItem) => {
    if (row.category === "platform") return
    ElMessageBox.confirm(
      `确定为服务「${row.name} (${row.code})」签发新的通信令牌吗？如果该服务已有正在使用的令牌，轮换后旧令牌将立即失效。`,
      "签发 / 轮换通信令牌",
      {
        confirmButtonText: "确认签发",
        cancelButtonText: "取消",
        type: "warning"
      }
    )
      .then(async () => {
        try {
          const res = await issueServiceTokenApi({ service: row.code })
          tokenInfo.value = {
            serviceName: row.name,
            serviceCode: row.code,
            token: res.data.token,
            isRotation: true
          }
          tokenDialogVisible.value = true
          ElMessage.success("通信令牌已签发")
        } catch (err: any) {
          ElMessage.error(err?.message || "签发令牌失败")
        }
      })
      .catch(() => {})
  }

  /** 表单提交成功回调 */
  const handleFormSuccess = async (createdResult?: CreateServiceResp) => {
    drawerVisible.value = false
    await fetchServices()
    if (createdResult?.token) {
      tokenInfo.value = {
        serviceName: createdResult.service.name,
        serviceCode: createdResult.service.code,
        token: createdResult.token,
        isRotation: false
      }
      tokenDialogVisible.value = true
    }
  }

  return {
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
  }
}
