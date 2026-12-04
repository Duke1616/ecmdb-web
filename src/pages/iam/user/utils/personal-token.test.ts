import { describe, expect, it } from "vitest"
import { PERSONAL_TOKEN_STATUS } from "@/api/iam/user/type"
import {
  formatMaskedTokenPrefix,
  formatTokenExpiryText,
  getPersonalTokenStateMeta,
  resolveTokenExpiresAt
} from "./personal-token"

describe("personal-token utils", () => {
  it("resolves preset and custom expiration timestamps", () => {
    const now = 1_700_000_000_000
    expect(resolveTokenExpiresAt("never", null, now)).toBe(0)
    expect(resolveTokenExpiresAt("7d", null, now)).toBe(now + 7 * 24 * 60 * 60 * 1000)
    expect(resolveTokenExpiresAt("custom", 1_750_000_000_000, now)).toBe(1_750_000_000_000)
    expect(resolveTokenExpiresAt("custom", null, now)).toBe(0)
  })

  it("evaluates active, disabled and expired token states", () => {
    const now = 1_700_000_000_000

    expect(
      getPersonalTokenStateMeta({ status: PERSONAL_TOKEN_STATUS.ACTIVE, expires_at: 0 }, now)
    ).toMatchObject({
      state: "active",
      label: "生效中",
      isActive: true,
      isExpired: false
    })

    expect(
      getPersonalTokenStateMeta({ status: PERSONAL_TOKEN_STATUS.DISABLED, expires_at: now + 60_000 }, now)
    ).toMatchObject({
      state: "disabled",
      label: "已禁用",
      isActive: false,
      isExpired: false
    })

    expect(
      getPersonalTokenStateMeta({ status: PERSONAL_TOKEN_STATUS.ACTIVE, expires_at: now - 1 }, now)
    ).toMatchObject({
      state: "expired",
      label: "已过期",
      isActive: true,
      isExpired: true
    })
  })

  it("formats masked token prefix and expiry text", () => {
    expect(formatMaskedTokenPrefix("eiam_pat_abc123")).toBe("eiam_pat_abc123••••••••")
    expect(formatMaskedTokenPrefix("")).toBe("eiam_pat_••••••••")
    expect(formatTokenExpiryText(0)).toBe("永不过期")
    expect(formatTokenExpiryText(1_700_000_000_000)).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
  })
})
