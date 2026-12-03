import { describe, expect, it, vi, beforeEach } from "vitest"

const { postMock, delMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  delMock: vi.fn()
}))

vi.mock("@@/utils/service", () => ({
  API_SERVICE: {
    IAM: "/iam"
  },
  default: {
    post: postMock,
    delete: delMock
  }
}))

import {
  listServicesApi,
  createServiceApi,
  updateServiceApi,
  deleteServiceApi,
  issueServiceTokenApi
} from "./index"

describe("iam service api", () => {
  beforeEach(() => {
    postMock.mockReset()
    delMock.mockReset()
  })

  it("lists services with optional category filter", async () => {
    await listServicesApi({ category: "external" })
    expect(postMock).toHaveBeenCalledWith({
      url: "/iam/service/list",
      data: { category: "external" }
    })

    await listServicesApi()
    expect(postMock).toHaveBeenLastCalledWith({
      url: "/iam/service/list",
      data: {}
    })
  })

  it("creates, updates, deletes service and issues token with expected endpoints", async () => {
    await createServiceApi({ code: "billing", name: "计费中心", issue_token: true })
    expect(postMock).toHaveBeenCalledWith({
      url: "/iam/service/create",
      data: { code: "billing", name: "计费中心", issue_token: true }
    })

    await updateServiceApi({ code: "billing", name: "计费服务", description: "desc" })
    expect(postMock).toHaveBeenCalledWith({
      url: "/iam/service/update",
      data: { code: "billing", name: "计费服务", description: "desc" }
    })

    await deleteServiceApi("billing/v1")
    expect(delMock).toHaveBeenCalledWith({
      url: "/iam/service/delete/billing%2Fv1"
    })

    await issueServiceTokenApi({ service: "billing" })
    expect(postMock).toHaveBeenCalledWith({
      url: "/iam/service/token",
      data: { service: "billing" }
    })
  })
})
