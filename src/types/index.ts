// 通用API响应类型
export interface ApiResponse<T = unknown> {
  data: T;
  message?: string;
  success?: boolean;
}

// 用户相关类型
export interface User {
  id: number;
  username: string;
  phone?: string;
  role: 'admin' | 'agent';
  credits?: number;
  invite_code?: string;
  invited_by?: number;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
  is_active?: boolean;
}

// 代理相关类型
export interface Agent {
  id: number;
  username: string;
  phone?: string;
  credits: number;
  invite_code: string;
  invited_by?: number;
  created_at: string;
  updated_at: string;
  is_active: boolean;
}

// 激活码相关类型
export interface ActivationCode {
  id: number;
  code: string;
  package_type: 'basic' | 'standard' | 'premium';
  credits: number;
  price: number;
  is_used: boolean;
  used_by?: number;
  created_by: number;
  created_at: string;
  used_at?: string;
  expires_at?: string;
}

// 统计数据类型
export interface AgentStats {
  total_agents: number;
  active_agents: number;
  total_credits_granted: number;
  total_credits_used: number;
  new_agents_this_month: number;
}

export interface UserStats {
  total_users: number;
  active_users: number;
  new_users_this_month: number;
  users_by_role: {
    admin: number;
    agent: number;
  };
}

// 登录表单类型
export interface LoginForm {
  username: string;
  password: string;
}

// 登录响应类型
export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

// 角色响应类型
export interface RoleResponse {
  role: string;
}

// 分页参数类型
export interface PaginationParams {
  page?: number;
  size?: number;
  search?: string;
}

// 分页响应类型
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

// 激活码生成参数类型
export interface GenerateCodeParams {
  package_type: 'basic' | 'standard' | 'premium';
  credits: number;
  price: number;
  quantity?: number;
}

// 授予积分参数类型
export interface GrantCreditsParams {
  credits: number;
}

// 更新用户参数类型
export interface UpdateUserParams {
  username?: string;
  phone?: string;
  role?: 'admin' | 'agent';
  is_active?: boolean;
}

// 更新代理参数类���
export interface UpdateAgentParams {
  username?: string;
  phone?: string;
  is_active?: boolean;
}