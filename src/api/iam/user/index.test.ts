import { beforeEach, describe, expect, it, vi } from "vitest"

const { getMock, postMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  deleteMock: vi.fn()
}))

vi.mock("@@/utils/service", () => ({
  API_SERVICE: {
    IAM: "/iam"
  },
  default: {
    get: getMock,
    post: postMock,
    delete: deleteMock
  }
}))

import {
  disableUserApi,
  enableUserApi,
  createPersonalTokenApi,
  deletePersonalTokenApi,
  listPersonalTokensApi,
  updatePersonalTokenStatusApi
} from "./index"
import { PERSONAL_TOKEN_STATUS } from "./type"

describe("iam user personal token api", () => {
  beforeEach(() => {
    getMock.mockReset()
    postMock.mockReset()
    deleteMock.mockReset()
  })

  it("lists current user personal tokens", async () => {
    await listPersonalTokensApi()
    expect(getMock).toHaveBeenCalledWith({
      url: "/iam/user/tokens"
    })
  })

  it("creates, updates status and deletes personal token with expected payloads", async () => {
    await createPersonalTokenApi({ name: "ci-deploy", expires_at: 1800000000000 })
    expect(postMock).toHaveBeenCalledWith({
      url: "/iam/user/tokens",
      data: { name: "ci-deploy", expires_at: 1800000000000 }
    })

    await updatePersonalTokenStatusApi({ id: 12, status: PERSONAL_TOKEN_STATUS.DISABLED })
    expect(postMock).toHaveBeenCalledWith({
      url: "/iam/user/tokens/status",
      data: { id: 12, status: 2 }
    })

    await deletePersonalTokenApi(12)
    expect(deleteMock).toHaveBeenCalledWith({
      url: "/iam/user/tokens/12"
    })
  })
})

describe("iam user lifecycle api", () => {
  it("disable 与 enable 走独立的停用/启用端点", async () => {
    await disableUserApi({ id: 7 })
    expect(postMock).toHaveBeenCalledWith({
      url: "/iam/user/disable",
      data: { id: 7 }
    })

    await enableUserApi({ id: 7 })
    expect(postMock).toHaveBeenCalledWith({
      url: "/iam/user/enable",
      data: { id: 7 }
    })
  })
})
