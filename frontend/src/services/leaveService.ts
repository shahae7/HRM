import authApi from '@/api/authApi'
import type { LeaveApplyPayload, LeaveApplyResponse, LeaveStatusUpdatePayload } from '@/features/leave/leaveType'

/**
 * POST /leaves/apply
 * Backend typically expects snake_case fields.
 */
export const applyLeave = async (payload: LeaveApplyPayload): Promise<LeaveApplyResponse> => {
  const response = await authApi.post<LeaveApplyResponse>('/leaves/apply', {
    leave_type: payload.leaveType,
    start_date: payload.startDate,
    end_date: payload.endDate,
    reason: payload.reason,
  })

  return response.data
}

/**
 * PATCH /leaves/:id/status
 * Backend typically expects snake_case fields.
 */
export const updateLeaveStatus = async (
  leaveId: number,
  payload: LeaveStatusUpdatePayload,
): Promise<LeaveApplyResponse> => {
  const response = await authApi.patch<LeaveApplyResponse>(`/leaves/${leaveId}/status`, payload)
  return response.data
}

function normalizeListResponse(raw: unknown): LeaveApplyResponse[] {
  if (Array.isArray(raw)) return raw as LeaveApplyResponse[]
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>
    for (const key of ['data', 'results', 'items', 'records', 'leaves']) {
      const v = o[key]
      if (Array.isArray(v)) return v as LeaveApplyResponse[]
    }
  }
  return []
}

/**
 * GET /leaves/
 * Expected to return all leave records (backend should enforce role permissions).
 */
export const fetchLeaves = async (params?: { limit?: number; offset?: number }): Promise<LeaveApplyResponse[]> => {
  const response = await authApi.get<unknown>('/leaves/', { params })
  return normalizeListResponse(response.data)
}

/**
 * GET /leaves/:id/status
 * Used to fetch the details shown on the right panel when a leave row is selected.
 */
export const fetchLeaveStatus = async (leaveId: number): Promise<LeaveApplyResponse> => {
  const response = await authApi.get<LeaveApplyResponse>(`/leaves/${leaveId}/status`)
  return response.data
}

/**
 * GET /leaves/me
 * Employee-specific list endpoint.
 */
export const fetchMyLeaves = async (params?: {
  status?: string
  limit?: number
  offset?: number
}): Promise<LeaveApplyResponse[]> => {
  const response = await authApi.get<unknown>('/leaves/me', { params })
  return normalizeListResponse(response.data)
}
