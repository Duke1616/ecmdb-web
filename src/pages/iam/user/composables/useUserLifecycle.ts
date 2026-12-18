import { Delete, Edit, Lock, Unlock } from "@element-plus/icons-vue"
import { deleteUserApi, disableUserApi, enableUserApi } from "@/api/iam/user"
import { IAM_CAPABILITIES } from "@/common/auth/capability"
import { useGovernanceActions } from "@/common/composables/useGovernanceActions"
import type { User } from "@/api/iam/user/type"

/** 账号生命周期状态：deleting 是注销中断后的驻留态，后端只允许重试注销 */
export type LifecycleStatus = "active" | "disable" | "deleting"

export const LIFECYCLE_LABEL: Record<LifecycleStatus, string> = {
  active: "正常",
  disable: "已停用",
  deleting: "注销中"
}

export const LIFECYCLE_TONE: Record<LifecycleStatus, "success" | "info" | "warning"> = {
  active: "success",
  disable: "info",
  deleting: "warning"
}

export function lifecycleStatusOf(status?: string): LifecycleStatus {
  return status === "disable" || status === "deleting" ? status : "active"
}

export type LifecycleAction = "disable" | "enable" | "purge"

/** 与后端 ErrUserNotDisabled 的前置条件对齐：未停用的主体不得注销 */
export function canPurge(status?: string): boolean {
  return status === "disable" || status === "deleting"
}

/** 停用/启用/注销的话术与前置条件只写一次，列表页与详情页共用，避免两处文案漂移 */
export function useUserLifecycle(onSuccess: (action: LifecycleAction) => void) {
  const { handleConfirmAction } = useGovernanceActions()

  const handleDisable = (row: User) =>
    handleConfirmAction({
      title: "停用账号确认",
      message: `停用后「${row.username}」的在线会话与各类令牌立即失效，需重新登录。外部身份源不会联动停用。`,
      api: () => disableUserApi({ id: row.id }),
      onSuccess: () => onSuccess("disable"),
      successMsg: "账号已停用",
      confirmType: "warning"
    })

  const handleEnable = (row: User) =>
    handleConfirmAction({
      title: "恢复账号确认",
      message: `恢复后「${row.username}」可重新登录，此前被吊销的会话不会复原。`,
      api: () => enableUserApi({ id: row.id }),
      onSuccess: () => onSuccess("enable"),
      successMsg: "账号已启用",
      confirmType: "primary"
    })

  const handlePurge = (row: User) =>
    handleConfirmAction({
      title: row.status === "deleting" ? "重试注销确认" : "注销账号确认",
      message:
        `注销将永久移除「${row.username}」及其角色、策略、用户组、租户入驻与个人令牌关联，` +
        `不会联动外部身份源，且不可恢复。`,
      api: () => deleteUserApi(row.id),
      onSuccess: () => onSuccess("purge"),
      successMsg: "主体已注销"
    })

  return { handleDisable, handleEnable, handlePurge }
}

type OperateItem = { name: string; code: string; type: string; icon: any; capability: string }

/** 行内动作项：状态决定能做什么，与后端 4010601 的前置条件同源 */
export function lifecycleOperateItems(row: User): OperateItem[] {
  const items: OperateItem[] = [
    { name: "编辑", code: "edit", type: "primary", icon: Edit, capability: IAM_CAPABILITIES.User.Edit }
  ]
  const status = lifecycleStatusOf(row.status)

  if (status === "deleting") {
    items.push({
      name: "重试注销",
      code: "purge",
      type: "danger",
      icon: Delete,
      capability: IAM_CAPABILITIES.User.Delete
    })
  } else if (status === "disable") {
    items.push(
      { name: "启用", code: "enable", type: "primary", icon: Unlock, capability: IAM_CAPABILITIES.User.Enable },
      { name: "注销", code: "purge", type: "danger", icon: Delete, capability: IAM_CAPABILITIES.User.Delete }
    )
  } else {
    items.push({
      name: "停用",
      code: "disable",
      type: "warning",
      icon: Lock,
      capability: IAM_CAPABILITIES.User.Disable
    })
  }
  return items
}
