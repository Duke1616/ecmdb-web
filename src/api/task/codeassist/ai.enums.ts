type EnumValue<T> = T[keyof T]

export const AIMessageRole = {
  USER: "USER",
  ASSISTANT: "ASSISTANT"
} as const

export type AIMessageRole = EnumValue<typeof AIMessageRole>

export const AIMessageStatus = {
  STREAMING: "STREAMING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED"
} as const

export type AIMessageStatus = EnumValue<typeof AIMessageStatus>

export const AIChangeSetStatus = {
  DRAFT: "DRAFT",
  VALIDATED: "VALIDATED",
  APPLYING: "APPLYING",
  CLEANUP_PENDING: "CLEANUP_PENDING",
  APPLIED: "APPLIED"
} as const

export type AIChangeSetStatus = EnumValue<typeof AIChangeSetStatus>

export const AIChangeOperation = {
  CREATE: "CREATE",
  UPDATE: "UPDATE",
  RENAME: "RENAME",
  DELETE: "DELETE"
} as const

export type AIChangeOperation = EnumValue<typeof AIChangeOperation>

export const AIDiagnosticSeverity = {
  ERROR: "ERROR",
  WARNING: "WARNING"
} as const

export type AIDiagnosticSeverity = EnumValue<typeof AIDiagnosticSeverity>

export const AIMessageStepKind = {
  THINKING: "thinking",
  SKILL: "skill",
  TOOL: "tool"
} as const

export type AIMessageStepKind = EnumValue<typeof AIMessageStepKind>

export const AIMessageStepStatus = {
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
  DENIED: "denied"
} as const

export type AIMessageStepStatus = EnumValue<typeof AIMessageStepStatus>

export const StreamEventName = {
  MESSAGE_STARTED: "message.started",
  MESSAGE_DELTA: "message.delta",
  MESSAGE_PROGRESS: "message.progress",
  MESSAGE_STEP: "message.step",
  MESSAGE_COMPLETED: "message.completed",
  MESSAGE_FAILED: "message.failed"
} as const

export type StreamEventName = EnumValue<typeof StreamEventName>
