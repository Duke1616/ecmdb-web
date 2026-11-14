import { describe, expect, it } from "vitest"
import { getReceiverTypeLabel } from "./receiver"

describe("接收者类型标签", () => {
  const cases: Array<[string, string]> = [
    ["user", "用户"],
    ["team", "团队"],
    ["department", "部门"],
    ["oncall", "排班"],
    ["unknown", "未知类型"]
  ]

  it.each(cases)("%s -> %s", (type, expected) => {
    expect(getReceiverTypeLabel(type)).toBe(expected)
  })
})