import { describe, expect, it } from "vitest"
import { toMillis } from "./day"

describe("时间戳归一化 toMillis", () => {
  const cases: Array<[number, number, string]> = [
    [1700000000, 1700000000000, "10 位秒级时间戳转毫秒"],
    [1700000000000, 1700000000000, "13 位毫秒时间戳保持不变"],
    [900000000, 900000000000, "2001 年前的 9 位秒级时间戳也应转毫秒"],
    [0, 0, "0 视为无效值原样返回"],
    [-1, -1, "负值原样返回不做放大"]
  ]

  it.each(cases)("%s: %d -> %d", (input, expected) => {
    expect(toMillis(input)).toBe(expected)
  })

  it("以 1e12 为秒/毫秒分界", () => {
    expect(toMillis(1e12)).toBe(1e12)
    expect(toMillis(1e12 - 1)).toBe((1e12 - 1) * 1000)
  })
})