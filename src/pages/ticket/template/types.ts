import type { createOrUpdateTemplateReq } from "@/api/ticket/template/types/template"
import type { dispatch } from "@/api/ticket/dispatch/types/dispatch"
import type { runner } from "@/api/task/runner/types/runner"
import type { OperateItem } from "@@/components/OperateBtn/types"

export type TemplateFormData = createOrUpdateTemplateReq

/** 模板业务寻址键正则：小写字母开头，仅含小写字母、数字、下划线与短横线，总长度 2-64 位 */
export const TEMPLATE_KEY_PATTERN = /^[a-z][a-z0-9_-]{1,63}$/

/**
 * 构建模板 Key 校验器：新建时必填，编辑存量无 Key 模板时允许补填或留空
 * @param getTemplateId 获取当前表单模板 ID 的函数
 */
export const createTemplateKeyValidator = (getTemplateId: () => number | undefined) => {
  return (_rule: unknown, value: string, callback: (error?: Error) => void) => {
    const trimmed = (value || "").trim()
    if (!trimmed) {
      if (!getTemplateId()) {
        callback(new Error("请输入模版标识"))
        return
      }
      callback()
      return
    }
    if (!TEMPLATE_KEY_PATTERN.test(trimmed)) {
      callback(new Error("需以小写字母开头，仅含小写字母、数字、下划线或短横线，长度 2-64 位"))
      return
    }
    callback()
  }
}

export const createDefaultTemplateFormData = (): TemplateFormData => ({
  id: undefined,
  key: "",
  manual_submit_mode: "catalog",
  name: "",
  desc: "",
  rules: undefined,
  options: undefined,
  icon: "",
  group_id: undefined,
  workflow_id: undefined,
  schedule_overrides: {}
})

export enum TicketTemplateAction {
  Edit = "edit",
  Sync = "sync",
  Dispatch = "dispatch",
  Clone = "clone",
  Delete = "delete"
}

export enum TemplateEditorStep {
  Info = 0,
  Designer = 1,
  Bindings = 2
}

export type TemplateManageGroupKey = number | "all"

export type TicketTemplateOperateItem = OperateItem<TicketTemplateAction>

export interface TemplateGroupFormExpose {
  handleCreate: () => void
  resetForm: () => void
  setForm: (data: { id: number; name: string; icon: string }) => void
}

export interface TemplateThirdPartyFormExpose {
  handleCreate: () => void
  resetForm: () => void
  setForm: (data: TemplateFormData) => void
}

export enum DispatchAction {
  Configure = "configure",
  Delete = "delete"
}

export type DispatchOperateItem = OperateItem<DispatchAction>

export interface AutomationDispatchRow {
  id: string
  automationNodeId: string
  dispatchId: number
  dispatch: dispatch
  nodeName: string
  runner?: runner
  runners: runner[]
}
