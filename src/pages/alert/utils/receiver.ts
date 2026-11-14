import { RECEIVER_TYPES } from "@/api/alert/escalation/types"

/** 接收者类型 → 中文标签，alert 各视图共享 */
export const getReceiverTypeLabel = (type: string): string => {
  const typeMap = {
    [RECEIVER_TYPES.USER]: "用户",
    [RECEIVER_TYPES.TEAM]: "团队",
    [RECEIVER_TYPES.DEPARTMENT]: "部门",
    [RECEIVER_TYPES.ONCALL]: "排班"
  }
  return typeMap[type as keyof typeof typeMap] || "未知类型"
}
