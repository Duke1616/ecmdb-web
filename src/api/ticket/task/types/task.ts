import type { TaskID, ProcessInstanceID } from "@/api/ticket/manager/types/manager"

export type { TaskID, ProcessInstanceID } from "@/api/ticket/manager/types/manager"

export interface Page {
  offset: number
  limit: number
}

export interface ListByTicketIDReq extends Page {
  ticket_id: number
}

export enum AutomationTaskStatus {
  Success = 1,
  Failed = 2,
  Running = 3,
  Waiting = 4,
  Blocked = 5,
  Submitting = 6,
  Cancelled = 7
}

export enum AutomationAttemptStatus {
  Submitting = "SUBMITTING",
  Running = "RUNNING",
  Success = "SUCCESS",
  Failed = "FAILED",
  Cancelled = "CANCELLED"
}

export enum AutomationTaskPhase {
  Ready = "READY",
  Submitting = "SUBMITTING",
  Running = "RUNNING",
  Succeeded = "SUCCEEDED",
  Failed = "FAILED",
  Blocked = "BLOCKED",
  Retrying = "RETRYING",
  Cancelled = "CANCELLED"
}

export interface AutomationTask {
  id: TaskID
  ticket_id: number
  process_instance_id: ProcessInstanceID
  node_id: string
  node_name: string
  process_version: number
  status: AutomationTaskStatus
  phase: AutomationTaskPhase
  scheduled_at: number
  original_scheduled_at: number
  compensation_node_id: string
  is_compensation: boolean
  current_attempt_id: number
  advanced_at: number
  cancelled_at: number
  last_error: string
  ctime: number
  utime: number
}

export interface AutomationAttempt {
  id: number
  task_id: TaskID
  attempt_no: number
  request_id: string
  default_runner_id: number
  runner_id: number
  route_rule_id: number
  execution_id: number
  status: AutomationAttemptStatus
  input: Record<string, unknown>
  output: string
  error: string
  submitted_at: number
  completed_at: number
  ctime: number
  utime: number
}

export interface ExecutionLog {
  id: number
  time: number
  content: string
}

export interface TasksResp {
  tasks: AutomationTask[]
  total: number
}

export interface ListAttemptsResp {
  attempts: AutomationAttempt[]
}

export interface AttemptInputResp {
  input?: import("@@/types/executionInput").ExecutionInputSnapshot
}

export interface LogsResp {
  logs: ExecutionLog[]
  max_id: number
}
