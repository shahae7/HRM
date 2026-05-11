export type AuthUser = {
  id: number
  firstname: string
  lastname: string
  email: string
  role: string
  employee_id: number
}

export type LoginPayload = {
  email: string
  password: string
}

export type LoginResponse = {
  access_token: string
  token_type: string
  employee_id: number
  user: AuthUser
}

export type SendSignupOtpPayload = {
  email: string
}

/** Response shape depends on backend; extend as needed. */
export type SendSignupOtpResponse = {
  message?: string
  success?: boolean
  detail?: string
}

export type VerifySignupOtpPayload = {
  email: string
  otp: string
}

export type VerifySignupOtpResponse = {
  message?: string
  success?: boolean
  detail?: string
}

export type SetPasswordPayload = {
  first_name: string
  last_name: string
  email: string
  password: string
  confirm_password: string
}

export type SetPasswordResponse = {
  message?: string
  success?: boolean
  detail?: string
}

export type ForgotPasswordPayload = {
  email: string
}

export type ForgotPasswordResponse = {
  message?: string
  success?: boolean
  detail?: string
}

export type VerifyForgotPasswordOtpPayload = {
  email: string
  otp: string
}

export type VerifyForgotPasswordOtpResponse = {
  message?: string
  success?: boolean
  detail?: string
}

export type ResetForgotPasswordPayload = {
  email: string
  password: string
  confirm_password: string
}

export type ResetForgotPasswordResponse = {
  message?: string
  success?: boolean
  detail?: string
}

export type AuthState = {
  accessToken: string | null
  user: AuthUser | null
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null
}

