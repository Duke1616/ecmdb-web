import { PERSONAL_TOKEN_STATUS, type PersonalTokenVO } from "@/api/iam/user/type"
import { formatTimestamp, toMillis } from "@@/utils/day"

/** 有效期预设类型 */
export type TokenExpiryPreset = "7d" | "30d" | "90d" | "365d" | "never" | "custom"

export interface ExpiryPresetOption {
  label: string
  value: TokenExpiryPreset
  days?: number
}

/** 有效期快捷选项 */
export const TOKEN_EXPIRY_PRESETS: ExpiryPresetOption[] = [
  { label: "7 天", value: "7d", days: 7 },
  { label: "30 天", value: "30d", days: 30 },
  { label: "90 天", value: "90d", days: 90 },
  { label: "1 年", value: "365d", days: 365 },
  { label: "永不过期", value: "never" },
  { label: "自定义", value: "custom" }
]

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * 根据有效期预设或自定义时间计算过期毫秒时间戳（0 表示永不过期）
 * @param preset 预设选项
 * @param customDateMs 自定义日期毫秒时间戳
 * @param nowMs 当前时间戳（便于测试注入）
 */
export function resolveTokenExpiresAt(
  preset: TokenExpiryPreset,
  customDateMs?: number | null,
  nowMs: number = Date.now()
): number {
  if (preset === "never") return 0
  if (preset === "custom") {
    return customDateMs && customDateMs > 0 ? customDateMs : 0
  }
  const matched = TOKEN_EXPIRY_PRESETS.find((item) => item.value === preset)
  if (!matched?.days) return 0
  return nowMs + matched.days * MS_PER_DAY
}

export type PersonalTokenVisualState = "active" | "disabled" | "expired"

export interface PersonalTokenStateMeta {
  state: PersonalTokenVisualState
  label: string
  tagType: "success" | "info" | "warning"
  isExpired: boolean
  isActive: boolean
}

/**
 * 统一判定个人令牌的展示状态（已过期优先于启用/禁用提示）
 * @param token 个人令牌对象
 * @param nowMs 当前毫秒时间戳
 */
export function getPersonalTokenStateMeta(
  token: Pick<PersonalTokenVO, "status" | "expires_at">,
  nowMs: number = Date.now()
): PersonalTokenStateMeta {
  const expiresAtMs = token.expires_at > 0 ? toMillis(token.expires_at) : 0
  const isExpired = expiresAtMs > 0 && expiresAtMs <= nowMs
  const isActive = token.status === PERSONAL_TOKEN_STATUS.ACTIVE

  if (isExpired) {
    return {
      state: "expired",
      label: "已过期",
      tagType: "warning",
      isExpired: true,
      isActive
    }
  }

  if (isActive) {
    return {
      state: "active",
      label: "生效中",
      tagType: "success",
      isExpired: false,
      isActive: true
    }
  }

  return {
    state: "disabled",
    label: "已禁用",
    tagType: "info",
    isExpired: false,
    isActive: false
  }
}

/**
 * 格式化令牌前缀为脱敏展示字符串
 * @param prefix 令牌前缀
 */
export function formatMaskedTokenPrefix(prefix: string): string {
  const trimmed = prefix.trim()
  if (!trimmed) return "eiam_pat_••••••••"
  return `${trimmed}••••••••`
}

/**
 * 格式化令牌过期时间文本
 * @param expiresAt 过期时间戳（0 表示永不过期）
 */
export function formatTokenExpiryText(expiresAt: number): string {
  if (!expiresAt || expiresAt <= 0) return "永不过期"
  return formatTimestamp(toMillis(expiresAt))
}
