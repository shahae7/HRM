import authApi from '@/api/authApi'
import type {
  WorkFromHomeApplyPayload,
  WorkFromHomeApplyResponse,
  WorkFromHomeStatusUpdatePayload,
} from '@/features/workfromhome/workfromhomeType'

/**
 * POST /wfh/apply
 * Backend typically expects snake_case fields.
 */
export const applyWorkFromHome = async (
  payload: WorkFromHomeApplyPayload,
): Promise<WorkFromHomeApplyResponse> => {
  const response = await authApi.post<WorkFromHomeApplyResponse>('/wfh/apply', {
    start_date: payload.startDate,
    end_date: payload.endDate,
    reason: payload.reason,
  })

  return response.data
}

function normalizeListResponse(raw: unknown): WorkFromHomeApplyResponse[] {
  if (Array.isArray(raw)) return raw as WorkFromHomeApplyResponse[]
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>
    for (const key of ['data', 'results', 'items', 'records', 'requests']) {
      const v = o[key]
      if (Array.isArray(v)) return v as WorkFromHomeApplyResponse[]
    }
  }
  return []
}

/**
 * GET /wfh/
 * Admin list endpoint.
 */
export const fetchWorkFromHome = async (params?: {
  limit?: number
  offset?: number
}): Promise<WorkFromHomeApplyResponse[]> => {
  const response = await authApi.get<unknown>('/wfh/', { params })
  return normalizeListResponse(response.data)
}

/**
 * GET /wfh/me
 * Employee list endpoint.
 */
export const fetchMyWorkFromHome = async (params?: {
  limit?: number
  offset?: number
}): Promise<WorkFromHomeApplyResponse[]> => {
  const response = await authApi.get<unknown>('/wfh/me', { params })
  return normalizeListResponse(response.data)
}

/**
 * PATCH /wfh/:id/status
 * Admin approve/reject.
 */
export const updateWorkFromHomeStatus = async (
  requestId: number,
  payload: WorkFromHomeStatusUpdatePayload,
): Promise<WorkFromHomeApplyResponse> => {
  const response = await authApi.patch<WorkFromHomeApplyResponse>(`/wfh/${requestId}/status`, payload)
  return response.data
}
