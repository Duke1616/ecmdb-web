import { describe, expect, it } from "vitest"
import { getSeverityCode, getSeverityLabel, getSeverityTagType } from "./severity"

describe("告警级别映射", () => {
  const cases: Array<[number, string, string, string]> = [
    [1, "P0", "P0 紧急", "danger"],
    [2, "P1", "P1 严重", "danger"],
    [3, "P2", "P2 错误", "warning"],
    [4, "P3", "P3 警告", "warning"],
    [5, "P4", "P4 提示", "info"]
  ]

  it.each(cases)("level %d → %s / %s / %s", (level, code, label, tagType) => {
    expect(getSeverityCode(level)).toBe(code)
    expect(getSeverityLabel(level)).toBe(label)
    expect(getSeverityTagType(level)).toBe(tagType)
  })

  it("level4 颜色为 warning（回归：AlertManager / RuleSelector 旧值误为 info）", () => {
    expect(getSeverityTagType(4)).toBe("warning")
  })

  it("未知级别兜底", () => {
    expect(getSeverityLabel(9)).toBe("级别9")
    expect(getSeverityTagType(9)).toBe("info")
  })
})