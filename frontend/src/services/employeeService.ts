import authApi from '@/api/authApi'
import type { EmployeeCreatePayload, EmployeeDetail, EmployeeListResponse } from '@/features/employees/employeesTypes'

export const fetchEmployees = async () => {
  const response = await authApi.get<EmployeeListResponse>('/employees/')
  return response.data
}

export const fetchEmployeeById = async (empId: number) => {
  const response = await authApi.get<EmployeeDetail>(`/employees/${empId}`)
  return response.data
}

export const createEmployee = async (payload: EmployeeCreatePayload) => {
  const response = await authApi.post<EmployeeDetail>('/employees/', payload)
  return response.data
}

export const updateEmployee = async (empId: number, payload: Partial<EmployeeDetail>) => {
  const response = await authApi.patch<EmployeeDetail>(`/employees/${empId}`, payload)
  return response.data
}

export const deleteEmployee = async (empId: number) => {
  const response = await authApi.delete<{ success: boolean }>(`/employees/${empId}`)
  return response.data
}
