import instance, { API_SERVICE } from "@@/utils/service"
import type * as service from "./type"

/** 查询服务目录列表 */
export function listServicesApi(data?: service.ListServicesReq) {
  return instance.post<service.ServiceItem[]>({
    url: `${API_SERVICE.IAM}/service/list`,
    data: data || {}
  })
}

/** 创建外部接入服务 */
export function createServiceApi(data: service.CreateServiceReq) {
  return instance.post<service.CreateServiceResp>({
    url: `${API_SERVICE.IAM}/service/create`,
    data
  })
}

/** 更新外部接入服务 */
export function updateServiceApi(data: service.UpdateServiceReq) {
  return instance.post<unknown>({
    url: `${API_SERVICE.IAM}/service/update`,
    data
  })
}

/** 删除外部接入服务（会同步清理关联权限/API 资产） */
export function deleteServiceApi(code: string) {
  return instance.delete<unknown>({
    url: `${API_SERVICE.IAM}/service/delete/${encodeURIComponent(code)}`
  })
}

/** 签发或轮换服务通信令牌 */
export function issueServiceTokenApi(data: service.IssueServiceTokenReq) {
  return instance.post<service.IssueServiceTokenResp>({
    url: `${API_SERVICE.IAM}/service/token`,
    data
  })
}
