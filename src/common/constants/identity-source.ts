/** 模板人员字段的身份标识来源选项 */
export interface IIdentitySourceOption {
  label: string
  value: string
}

/** 支持的外部身份来源类型（与后端 flowdsl.IdentitySource 保持一致） */
export const IDENTITY_SOURCE_OPTIONS: IIdentitySourceOption[] = [
  { label: "系统用户名", value: "username" },
  { label: "飞书 UnionID", value: "feishu.union_id" },
  { label: "飞书 UserID", value: "feishu.user_id" },
  { label: "企微 UserID", value: "wechat.user_id" },
  { label: "邮箱", value: "email" },
  { label: "手机号", value: "phone" }
]

/** 根据身份来源值获取中文展示名称 */
export const getIdentitySourceLabel = (source?: string): string => {
  if (!source || source === "username") return ""
  return IDENTITY_SOURCE_OPTIONS.find((opt) => opt.value === source)?.label || source
}
