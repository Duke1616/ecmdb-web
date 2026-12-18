/** 用户基本信息 */
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
  AuthenticationResponseJSON
} from "@simplewebauthn/browser"

export interface PasskeyRegisterOptionsResponse {
  options: {
    publicKey: PublicKeyCredentialCreationOptionsJSON
  }
  session_token: string
}

export interface PasskeyLoginOptionsResponse {
  options: {
    publicKey: PublicKeyCredentialRequestOptionsJSON
  }
  session_token: string
}

export interface PasskeyLoginFinishRequest {
  credential: AuthenticationResponseJSON
  session_token: string
}

export interface PasskeyRegisterFinishRequest {
  credential: RegistrationResponseJSON
  session_token: string
}

export interface IdentityVo {
  provider: string
  identity_id: string
  passkey_info?: PasskeyInfo
}

export interface PasskeyInfo {
  sign_count: number
  backup_eligible: boolean
  backup_state: boolean
  nickname: string
}

export interface MfaTotpSetupResponse {
  secret: string
  qrcode_url: string
}

export interface MfaTotpBindRequest {
  code: string
  secret: string
}

export interface MfaLoginVerifyRequest {
  mfa_token: string
  code: string
}

export interface User {
  id: number
  username: string
  email: string
  nickname: string
  avatar: string
  job_title: string
  phone: string
  source: string
  ctime: number
  is_member?: boolean
  is_system_space?: boolean
  utime: number
  last_login_at: number
  console_login: boolean
  mfa_bound: boolean
  mfa_type: string
  status: string
  identities: Identity[]
}

/** 身份认证信息 */
export interface Identity {
  provider: string
  ldap_info?: LdapInfo
  wechat_info?: WechatInfo
  feishu_info?: FeishuInfo
}

/** LDAP 详细信息 */
export interface LdapInfo {
  dn: string
}

/** 微信 详细信息 */
export interface WechatInfo {
  user_id: string
}

/** 飞书 详细信息 */
export interface FeishuInfo {
  open_id: string
  user_id: string
}

/** 租户/空间信息 */
export interface Tenant {
  id: number
  name: string
  code: string
  domain: string
  status?: number
}

/** 注册请求 */
export interface SignupRequest {
  username: string
  password: string
  confirm_password: string
  email: string
  nickname: string
  avatar: string
  job_title: string
}

/** LDAP 登录请求 */
export interface LoginLdapRequest {
  username: string
  password: string
}

/** 系统登录请求 */
export interface LoginSystemRequest {
  username: string
  password: string
}

/** 用户列表数据 */
export interface UserListData {
  total: number
  users: User[]
}

/** 用户详情数据 */
export interface UserData {
  user: User
  tenants: Tenant[]
  current_tenant_id: number
  is_admin: boolean
  bind_token?: string
  permissions: string[]
  redirect_url?: string
}

/** 更新用户请求 */
export interface UpdateUserReq {
  id: number
  username: string
  email: string
  nickname: string
  avatar: string
  job_title: string
}

/** 修改密码请求 */
export interface UpdatePasswordRequest {
  old_password: string
  new_password: string
  confirm_password: string
}

/** 用户列表请求 */
export interface ListUserRequest {
  offset: number
  limit: number
  keyword?: string
  /** 按用户名精确批量查询（优先级高于 keyword 模糊搜索） */
  usernames?: string[]
}

/** 批量删除用户请求 */
export interface BatchDeleteReq {
  ids: number[]
}

/** 停用账号请求 */
export interface DisableUserReq {
  id: number
  /** 需同步停用的外部身份源标识，留空表示仅停用本地账号 */
  providers?: string[]
}

/** 启用账号请求 */
export interface EnableUserReq {
  id: number
}

/** 停用时的外部身份源联动结果 */
export interface LinkageResult {
  provider: string
  identity: string
  success: boolean
  message: string
}

/** 批量注销的逐账号结果 */
export interface DeleteUserResult {
  id: number
  success: boolean
  message?: string
}

/** 角色关联用户列表请求 */
export interface ListRoleUsersReq extends ListUserRequest {
  role_code: string
}

/** 搜索 LDAP 用户请求 */
export interface SearchLdapUserReq {
  keywords: string
  offset: number
  limit: number
}

/** LDAP 列表用户信息 */
export interface LdapSyncUser extends User {
  is_synced: boolean
}

/** 同步 LDAP 用户请求 */
export interface SyncLdapUserReq {
  users: LdapSyncUser[]
}

/** LDAP 用户列表响应 */
export interface LdapUserListData {
  total: number
  users: LdapSyncUser[]
}

/** 绑定身份请求 */
export interface BindIdentityRequest {
  user_id: number
  provider: string
  ldap_info?: LdapInfo
  wechat_info?: WechatInfo
  feishu_info?: FeishuInfo
}

/** 解绑身份请求 */
export interface UnbindIdentityRequest {
  user_id: number
  provider: string
  identity_id: string
}

/** 批量治理身份请求 */
export interface ManageIdentitiesRequest {
  user_id: number
  ldap_info?: LdapInfo
  wechat_info?: WechatInfo
  feishu_info?: FeishuInfo
}

/** OIDC 渲染授权 URL 请求 */
export interface OidcRenderRequest {
  source_id: string
}

/** OIDC 渲染授权 URL 响应（后端 Data 直接返回 URL 字符串） */
export type OidcRenderResponse = string

/** OIDC 回调登录请求 */
export interface OidcCallbackRequest {
  code: string
  state: string
}

/** 账号绑定确认请求 */
export interface BindConfirmRequest {
  username: string
  password: string
  bind_token: string
}

/** 个人访问令牌状态（与后端 domain.Status 对齐：1 启用，2 禁用） */
export const PERSONAL_TOKEN_STATUS = {
  ACTIVE: 1,
  DISABLED: 2
} as const

export type PersonalTokenStatus = (typeof PERSONAL_TOKEN_STATUS)[keyof typeof PERSONAL_TOKEN_STATUS]

/** 个人访问令牌视图对象 */
export interface PersonalTokenVO {
  id: number
  tenant_id: number
  name: string
  token_prefix: string
  raw_token?: string
  expires_at: number
  status: number
  ctime: number
}

/** 创建个人访问令牌请求 */
export interface CreatePersonalTokenRequest {
  name: string
  expires_at: number
}

/** 更新个人访问令牌状态请求 */
export interface UpdatePersonalTokenStatusRequest {
  id: number
  status: PersonalTokenStatus
}
