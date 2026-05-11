import authApi from '@/api/authApi'
import type { StackCreatePayload, StackDetail, StackListResponse } from '@/features/stack/stackTypes'

export const fetchStacks = async () => {
  const response = await authApi.get<StackListResponse>('/stacks/')
  return response.data
}

export const fetchStackById = async (stackId: number) => {
  const response = await authApi.get<StackDetail>(`/stacks/${stackId}`)
  return response.data
}

export const createStack = async (payload: StackCreatePayload) => {
  const response = await authApi.post<StackDetail>('/stacks/', payload)
  return response.data
}

export const updateStack = async (stackId: number, payload: StackCreatePayload) => {
  const response = await authApi.put<StackDetail>(`/stacks/${stackId}`, payload)
  return response.data
}

export const deleteStack = async (stackId: number) => {
  const response = await authApi.delete<{ success: boolean }>(`/stacks/${stackId}`)
  return response.data
}
