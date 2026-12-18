import { ref, computed, onMounted, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { Lock, Unlock } from "@element-plus/icons-vue"
import { IAM_CAPABILITIES } from "@/common/auth/capability"
import { userDetailApi } from "@/api/iam/user"
import type { User, Tenant } from "@/api/iam/user/type"
import { useGovernanceActions } from "@/common/composables/useGovernanceActions"
import { canPurge, lifecycleStatusOf, useUserLifecycle } from "./useUserLifecycle"
import { formatTimestamp } from "@@/utils/day"

export function useUserDetail() {
  const route = useRoute()
  const router = useRouter()
  const { handleCopy } = useGovernanceActions()
  const {
    handleDisable,
    handleEnable,
    handlePurge: purgeUser
  } = useUserLifecycle((action) => (action === "purge" ? router.back() : loadDetail()))

  // 1. 既然日志显示返回的是 User 对象，我们直接以 User 类型存储
  const rawData = ref<User>()
  const loading = ref(true)
  const editVisible = ref(false)

  // 2. 这里的 userInfo 直接指向 rawData 即可
  const userInfo = computed<User | undefined>(() => rawData.value)
  // 3. 租户列表如果接口没返回，暂时默认为空
  const userTenants = ref<Tenant[]>([])

  const loadDetail = async (targetId?: string | number) => {
    const rawId = targetId || route.query.id || route.query.username || route.query.userId

    if (!rawId) {
      loading.value = false
      return
    }

    const isNumeric = !isNaN(Number(rawId))
    const params = isNumeric ? { id: Number(rawId) } : { username: String(rawId) }

    loading.value = true
    try {
      const { data }: any = await userDetailApi(params)
      rawData.value = data.user || data
      userTenants.value = data.tenants ?? []
    } catch (err: any) {
      console.error("[useUserDetail] Load failed:", err)
    } finally {
      loading.value = false
    }
  }

  watch(
    () => route.query.id || route.query.username || route.query.userId,
    (newId) => {
      // 确保 newId 是字符串而非 string[]
      const id = Array.isArray(newId) ? newId[0] : newId
      if (id) loadDetail(id)
    }
  )

  /** 详情页头部动作随状态流转：正常只能停用，停用后才能注销，注销中只留重试 */
  const lifecycleActions = computed(() => {
    const status = lifecycleStatusOf(userInfo.value?.status)
    return {
      canPurge: canPurge(userInfo.value?.status) && !!userInfo.value?.is_member,
      purgeLabel: status === "deleting" ? "重试注销" : "注销主体",
      switchAction:
        status === "active"
          ? { capability: IAM_CAPABILITIES.User.Disable, label: "停用主体", icon: Lock }
          : status === "disable"
            ? { capability: IAM_CAPABILITIES.User.Enable, label: "恢复主体", icon: Unlock }
            : undefined
    }
  })

  /** 头部同一个动作位承载停用与启用，按当前状态分发 */
  const handleSwitch = () => {
    const target = userInfo.value
    if (!target) return
    if (lifecycleStatusOf(target.status) === "active") handleDisable(target)
    else handleEnable(target)
  }

  const handlePurge = () => {
    const target = userInfo.value
    if (target) purgeUser(target)
  }

  const handleEdit = () => {
    editVisible.value = true
  }

  const handleEditSuccess = () => {
    editVisible.value = false
    loadDetail()
  }

  const copyText = (text: string) => {
    handleCopy(text, "标识信息")
  }

  onMounted(() => {
    loadDetail()
  })

  return {
    userInfo,
    userTenants,
    loading,
    editVisible,
    loadDetail,
    lifecycleActions,
    handleSwitch,
    handlePurge,
    handleEdit,
    handleEditSuccess,
    formatTimestamp,
    copyText
  }
}
