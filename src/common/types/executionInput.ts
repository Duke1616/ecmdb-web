export interface ExecutionInputRow {
  key: string
  group?: "args"
  value?: string
  source?: string
  // 从低到高记录该输入经历过的来源，最后一项是当前来源
  chain?: string[]
  secret?: boolean
}

export interface ExecutionInputSnapshot {
  parameters: ExecutionInputRow[]
  variables: ExecutionInputRow[]
}
