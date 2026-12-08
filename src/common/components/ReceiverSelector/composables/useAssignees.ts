import { ref, Ref } from "vue"

export interface Assignee {
  rule: string
  values: string[]
  source?: string
}

export function useAssignees(initialAssignees: Ref<any[]>) {
  const tempAssignees = ref<Assignee[]>([])

  // 初始化
  const init = () => {
    tempAssignees.value = JSON.parse(JSON.stringify(initialAssignees.value))
  }

  // 查找指定规则的 assignee
  const findAssignee = (rule: string) => {
    return tempAssignees.value.find((a) => a.rule === rule)
  }

  // 获取指定规则的 keys
  const getKeys = (rule: string): string[] => {
    const assignee = findAssignee(rule)
    return assignee ? assignee.values : []
  }

  // 通用的 toggle 逻辑
  const toggleValue = (rule: string, id: string) => {
    let assignee = findAssignee(rule)
    if (!assignee) {
      assignee = { rule, values: [] }
      tempAssignees.value.push(assignee)
    }

    const idx = assignee.values.indexOf(id)
    if (idx > -1) {
      assignee.values.splice(idx, 1)
    } else {
      assignee.values.push(id)
    }

    // 如果 values 为空，移除该 assignee
    if (assignee.values.length === 0) {
      tempAssignees.value = tempAssignees.value.filter((a) => a.rule !== rule)
    }
  }

  // 设置指定规则的 values
  const setValues = (rule: string, values: string[]) => {
    let assignee = findAssignee(rule)
    if (!assignee) {
      assignee = { rule, values: [] }
      tempAssignees.value.push(assignee)
    }
    assignee.values = values

    if (assignee.values.length === 0) {
      tempAssignees.value = tempAssignees.value.filter((a) => a.rule !== rule)
    }
  }

  // 添加规则
  const addRule = (rule: string, values: string[] = [], source?: string) => {
    // template 规则允许按不同字段/来源追加多条；其余规则按 rule 唯一覆盖
    if (rule === "template") {
      const normalizedSource = source || "username"
      const idx = tempAssignees.value.findIndex(
        (a) => a.rule === "template" && a.values[0] === values[0] && a.values[1] === values[1]
      )
      const next: Assignee = { rule, values, source: normalizedSource }
      if (idx > -1) {
        tempAssignees.value[idx] = next
      } else {
        tempAssignees.value.push(next)
      }
      return
    }

    const existing = findAssignee(rule)
    if (existing) {
      existing.values = values
    } else {
      tempAssignees.value.push({ rule, values })
    }
  }

  // 移除规则
  const removeRule = (index: number) => {
    tempAssignees.value.splice(index, 1)
  }

  // 切换系统规则（无 values 的规则）
  const toggleSystemRule = (rule: string) => {
    const idx = tempAssignees.value.findIndex((a) => a.rule === rule)
    if (idx > -1) {
      tempAssignees.value.splice(idx, 1)
    } else {
      tempAssignees.value.push({ rule, values: [] })
    }
  }

  // 获取所有系统规则的 keys
  const getSystemRuleKeys = () => {
    return tempAssignees.value.map((a) => a.rule)
  }

  // 移除指定规则下的某个值
  const removeValueByRule = (rule: string, value: string) => {
    const assignee = findAssignee(rule)
    if (assignee) {
      const idx = assignee.values.indexOf(value)
      if (idx > -1) {
        assignee.values.splice(idx, 1)
      }
      if (assignee.values.length === 0) {
        tempAssignees.value = tempAssignees.value.filter((a) => a.rule !== rule)
      }
    }
  }

  return {
    tempAssignees,
    init,
    findAssignee,
    getKeys,
    toggleValue,
    setValues,
    addRule,
    removeRule,
    removeValueByRule,
    toggleSystemRule,
    getSystemRuleKeys
  }
}
