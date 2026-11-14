import { ALERT_LEVEL_OPTIONS } from "@/api/alert/rule/types/rule"

/** 告警级别（level 1..5）→ P 编号 / 文案 / 标签颜色，common 选择器与 alert 各视图共享 */

export type SeverityTagType = "primary" | "success" | "warning" | "info" | "danger"

const findLevelOption = (level: number) => ALERT_LEVEL_OPTIONS.find((item) => item.value === level)

/** 紧凑编号 P0..P4，派生自 ALERT_LEVEL_OPTIONS.priority */
export const getSeverityCode = (level: number): string => findLevelOption(level)?.priority ?? `P${Math.max(level - 1, 0)}`

/** 完整文案，派生自 ALERT_LEVEL_OPTIONS.label */
export const getSeverityLabel = (level: number): string => findLevelOption(level)?.label ?? `级别${level}`

const SEVERITY_TAG_TYPES: Record<number, SeverityTagType> = {
  1: "danger",
  2: "danger",
  3: "warning",
  4: "warning",
  5: "info"
}

/** 标签颜色：config 存 hex，el-tag type 在此单独映射 */
export const getSeverityTagType = (level: number): SeverityTagType => SEVERITY_TAG_TYPES[level] || "info"