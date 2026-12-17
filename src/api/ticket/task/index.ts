import type * as task from "./types/task"
import type { TaskID } from "@/api/ticket/manager/types/manager"
import instance from "@/common/utils/service"
import { API_SERVICE } from "@@/utils/service"

const TASK_API = `${API_SERVICE.TICKET}/task`

export function listTasksApi(data: task.Page) {
  return instance.post<task.TasksResp>({ url: `${TASK_API}/list`, data })
}

export function listTasksByTicketIdApi(data: task.ListByTicketIDReq) {
  return instance.post<task.TasksResp>({ url: `${TASK_API}/list/by_ticket_id`, data })
}

export function retryTaskApi(id: TaskID) {
  return instance.post<void>({ url: `${TASK_API}/retry`, data: { id } })
}

export function terminateTaskApi(id: TaskID, reason: string) {
  return instance.post<void>({ url: `${TASK_API}/terminate`, data: { id, reason } })
}

export function listTaskAttemptsApi(taskId: TaskID) {
  return instance.post<task.ListAttemptsResp>({ url: `${TASK_API}/attempt/list`, data: { task_id: taskId } })
}

export function getTaskAttemptInputApi(taskId: TaskID, attemptId: number) {
  return instance.post<task.AttemptInputResp>({
    url: `${TASK_API}/attempt/input`,
    data: { task_id: taskId, attempt_id: attemptId }
  })
}

export function getTaskAttemptLogsApi(attemptId: number, minId = 0, limit = 1000) {
  return instance.post<task.LogsResp>({
    url: `${TASK_API}/attempt/logs`,
    data: { attempt_id: attemptId, min_id: minId, limit }
  })
}
