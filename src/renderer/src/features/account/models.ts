export type UserRole = 'admin' | 'user'

export interface AccountProfile {
  id: string
  email: string | null
  role: UserRole
  avatar_path: string | null
  created_at: string
  updated_at: string
}

export interface LoginForm {
  email: string
  password: string
}

export interface RegisterForm {
  email: string
  password: string
  confirmPassword: string
}