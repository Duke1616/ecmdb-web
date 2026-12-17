import { describe, expect, it } from "vitest"
import { formatEmbeddedJson } from "./embeddedJson"

describe("内嵌 JSON 字符串展开 formatEmbeddedJson", () => {
  it("展开对象字符串并记录字段名", () => {
    const result = formatEmbeddedJson({ user_info: '{"id":1,"username":"luankz"}', ticket_id: 1161 })

    expect(JSON.parse(result.text)).toEqual({ user_info: { id: 1, username: "luankz" }, ticket_id: 1161 })
    expect(result.expandedKeys).toEqual(["user_info"])
  })

  it("数组字符串同样展开", () => {
    const result = formatEmbeddedJson({ targets: '[{"ip":"10.0.0.1"}]' })

    expect(JSON.parse(result.text)).toEqual({ targets: [{ ip: "10.0.0.1" }] })
    expect(result.expandedKeys).toEqual(["targets"])
  })

  it("标量字符串与普通文本保持原样", () => {
    const result = formatEmbeddedJson({ port: "8443", flag: "true", note: "不是 JSON" })

    expect(JSON.parse(result.text)).toEqual({ port: "8443", flag: "true", note: "不是 JSON" })
    expect(result.expandedKeys).toEqual([])
  })

  it("非法 JSON 字符串保持原样", () => {
    const result = formatEmbeddedJson({ broken: '{"id":1' })

    expect(JSON.parse(result.text).broken).toBe('{"id":1')
    expect(result.expandedKeys).toEqual([])
  })

  it("嵌套的内嵌字符串递归展开", () => {
    const result = formatEmbeddedJson({ outer: '{"inner":"{\\"a\\":1}"}' })

    expect(JSON.parse(result.text)).toEqual({ outer: { inner: { a: 1 } } })
    expect(result.expandedKeys).toEqual(["outer", "inner"])
  })

  it("同名内嵌字段只记录一次", () => {
    const result = formatEmbeddedJson({ a: '{"x":1}', b: { a: '{"y":2}' } })

    expect(result.expandedKeys).toEqual(["a"])
  })

  it("expand 为 false 时保持原始转义输出", () => {
    const result = formatEmbeddedJson({ user_info: '{"id":1}' }, false)

    expect(result.text).toContain('\\"id\\"')
    expect(result.expandedKeys).toEqual([])
  })

  it("空值兜底为空对象", () => {
    expect(formatEmbeddedJson(undefined).text).toBe("{}")
  })
})
