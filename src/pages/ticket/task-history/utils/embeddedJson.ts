export interface EmbeddedJsonFormat {
  text: string
  expandedKeys: string[]
}

// 只展开能解析成对象或数组的字符串，标量与非法 JSON 一律保持原样，避免改写普通文本的展示语义。
const parseEmbedded = (value: string): unknown => {
  const trimmed = value.trim()
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return undefined
  try {
    const parsed = JSON.parse(trimmed)
    return typeof parsed === "object" && parsed !== null ? parsed : undefined
  } catch {
    return undefined
  }
}

/**
 * 格式化 JSON 并把内嵌的 JSON 字符串展开成真实结构。
 * 入参里的 user_info 等字段在服务端就是序列化后的字符串，展开后便于阅读；
 * expandedKeys 用于在界面上标明哪些字段被展开过，防止误判脚本实际拿到的类型。
 */
export const formatEmbeddedJson = (value: unknown, expand = true): EmbeddedJsonFormat => {
  const expanded = new Set<string>()
  const text = JSON.stringify(
    value ?? {},
    (key, raw) => {
      if (!expand || typeof raw !== "string") return raw
      const parsed = parseEmbedded(raw)
      if (parsed === undefined) return raw
      if (key) expanded.add(key)
      return parsed
    },
    2
  )
  return { text: text ?? "", expandedKeys: [...expanded] }
}
