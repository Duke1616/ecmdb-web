import type { ServiceCategory } from "@/api/iam/permission/type"

export type { ServiceCategory }

/** 接入服务实体 */
export interface ServiceItem {
  id: number
  code: string
  name: string
  category: ServiceCategory
  tenant_id: number
  description: string
  ctime: number
  utime: number
}

/** 查询服务列表请求 */
export interface ListServicesReq {
  category?: ServiceCategory
}

/** 创建外部服务请求 */
export interface CreateServiceReq {
  code: string
  name: string
  description?: string
  issue_token?: boolean
}

/** 创建外部服务响应 */
export interface CreateServiceResp {
  service: ServiceItem
  token?: string
}

/** 更新外部服务请求 */
export interface UpdateServiceReq {
  code: string
  name: string
  description?: string
}

/** 签发/轮换服务通信令牌请求 */
export interface IssueServiceTokenReq {
  service: string
}

/** 签发/轮换服务通信令牌响应 */
export interface IssueServiceTokenResp {
  token: string
}
