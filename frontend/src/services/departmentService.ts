import authApi from '@/api/authApi'
import type { DepartmentCreatePayload, DepartmentDetail, DepartmentListResponse } from '@/features/department/departmentTypes'

export const fetchDepartments = async () => {
  const response = await authApi.get<DepartmentListResponse>('/departments/')
  return response.data
}

export const fetchDepartmentById = async (deptId: number) => {
  const response = await authApi.get<DepartmentDetail>(`/departments/${deptId}`)
  return response.data
}

export const createDepartment = async (payload: DepartmentCreatePayload) => {
  const response = await authApi.post<DepartmentDetail>('/departments/', payload)
  return response.data
}

export const updateDepartment = async (deptId: number, payload: DepartmentCreatePayload) => {
  const response = await authApi.put<DepartmentDetail>(`/departments/${deptId}`, payload)
  return response.data
}

export const deleteDepartment = async (deptId: number) => {
  const response = await authApi.delete<{ success: boolean }>(`/departments/${deptId}`)
  return response.data
}
