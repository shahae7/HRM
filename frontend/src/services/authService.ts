import authApi from '@/api/authApi'
import type {
  LoginPayload,
  LoginResponse,
  SendSignupOtpPayload,
  SendSignupOtpResponse,
  SetPasswordPayload,
  SetPasswordResponse,
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  VerifyForgotPasswordOtpPayload,
  VerifyForgotPasswordOtpResponse,
  ResetForgotPasswordPayload,
  ResetForgotPasswordResponse,
  VerifySignupOtpPayload,
  VerifySignupOtpResponse,
} from '@/features/auth/authTypes'

export const loginRequest = async (payload: LoginPayload) => {
  const response = await authApi.post<LoginResponse>('/auth/login', payload)
  return response.data
}

export const sendSignupOtp = async (payload: SendSignupOtpPayload) => {
  const response = await authApi.post<SendSignupOtpResponse>('/auth/send-signup-otp', payload)
  return response.data
}

export const verifySignupOtp = async (payload: VerifySignupOtpPayload) => {
  const response = await authApi.post<VerifySignupOtpResponse>('/auth/verify-signup-otp', payload)
  return response.data
}

export const setPasswordRequest = async (payload: SetPasswordPayload) => {
  const response = await authApi.post<SetPasswordResponse>('/auth/set-password', payload)
  return response.data
}

export const forgotPasswordRequest = async (payload: ForgotPasswordPayload) => {
  const response = await authApi.post<ForgotPasswordResponse>('/auth/forgot-password', payload)
  return response.data
}

export const verifyForgotPasswordOtpRequest = async (payload: VerifyForgotPasswordOtpPayload) => {
  const response = await authApi.post<VerifyForgotPasswordOtpResponse>('/auth/verify-forgot-otp', payload)
  return response.data
}

export const resetForgotPasswordRequest = async (payload: ResetForgotPasswordPayload) => {
  const response = await authApi.post<ResetForgotPasswordResponse>('/auth/reset-password', payload)
  return response.data
}

