import { describe, expect, it, vi } from "vitest"
import type { User } from "@/api/iam/user/type"
import { canPurge, lifecycleOperateItems, lifecycleStatusOf } from "./useUserLifecycle"

vi.mock("@/api/iam/user", () => ({
  deleteUserApi: vi.fn(),
  disableUserApi: vi.fn(),
  enableUserApi: vi.fn()
}))

// 状态机本身不触发弹窗，替身仅用于切断 element-plus 样式依赖
vi.mock("@/common/composables/useGovernanceActions", () => ({
  useGovernanceActions: () => ({ handleConfirmAction: vi.fn() })
}))

vi.mock("@element-plus/icons-vue", () => ({
  Delete: {},
  Edit: {},
  Lock: {},
  Unlock: {}
}))

const userOf = (status: string): User => ({ id: 7, username: "alice", status }) as User

describe("用户生命周期状态机", () => {
  it.each([
    ["active", ["edit", "disable"]],
    ["disable", ["edit", "enable", "purge"]],
    ["deleting", ["edit", "purge"]],
    ["unknown-status", ["edit", "disable"]]
  ])("状态 %s 暴露的操作为 %j", (status, codes) => {
    expect(lifecycleOperateItems(userOf(status)).map((item) => item.code)).toEqual(codes)
  })

  it("未停用的主体不允许注销，注销中的主体仍可重试", () => {
    expect(canPurge(userOf("active").status)).toBe(false)
    expect(canPurge(userOf("disable").status)).toBe(true)
    expect(canPurge(userOf("deleting").status)).toBe(true)
    expect(canPurge(undefined)).toBe(false)
  })

  it("后端新增状态时按正常态兜底，避免动作列表整体消失", () => {
    expect(lifecycleStatusOf("pending_review")).toBe("active")
    expect(lifecycleStatusOf("deleting")).toBe("deleting")
  })
})
