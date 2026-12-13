import { describe, expect, it } from "vitest"
import { CODE_ASSIST_PROFILES, DEFAULT_PROFILE_ID } from "./constants"

describe("CodeAssist profiles", () => {
  it("默认使用自然语言智能协作", () => {
    const profile = CODE_ASSIST_PROFILES.find((item) => item.id === DEFAULT_PROFILE_ID)

    expect(profile?.label).toBe("智能协作")
    expect(profile?.description).toContain("自动理解意图")
  })

  it("仅保留读写协作与只读审阅两种核心模式", () => {
    expect(CODE_ASSIST_PROFILES).toHaveLength(2)
    expect(CODE_ASSIST_PROFILES.every((profile) => !("prompt" in profile))).toBe(true)
  })
})
