interface TenantDisplayLike {
  name: string
  code: string
}

export const getTenantDisplayName = (tenant: TenantDisplayLike, username?: string) => {
  const loginUsername = username?.trim()
  return loginUsername && tenant.code === `${loginUsername}-personal` ? "我的个人空间" : tenant.name
}

export interface TenantLike {
  id?: number | string | null
  name?: string | null
  code?: string | null
  domain?: string | null
}

const SYSTEM_TENANT_ID = 1
const SYSTEM_TENANT_CODES = new Set(["system", "root", "system_root", "system-root"])
const SYSTEM_TENANT_NAMES = new Set(["系统根管理空间", "系统租户", "系统管理空间"])

export const isSystemTenant = (
  currentTenantId: number | string | null | undefined,
  currentTenant?: TenantLike | null
) => {
  const tenantId = Number(currentTenant?.id ?? currentTenantId)
  if (tenantId === SYSTEM_TENANT_ID) return true

  const code = currentTenant?.code?.trim().toLowerCase()
  const domain = currentTenant?.domain?.trim().toLowerCase()
  const name = currentTenant?.name?.trim()

  return Boolean(
    (code && SYSTEM_TENANT_CODES.has(code)) ||
      (domain && SYSTEM_TENANT_CODES.has(domain)) ||
      (name && SYSTEM_TENANT_NAMES.has(name))
  )
}
