import authApi from '@/api/authApi'
import type {
  AttendanceSummaryCreatePayload,
  AttendanceSummaryDetail,
  AttendanceSummaryListQuery,
  AttendanceSummaryListResponse,
} from '@/features/attendencesummary/attendencesummaryTypes'

/** Pull list items from common API shapes (GET). */
function extractSummaryRows(raw: unknown): AttendanceSummaryDetail[] {
  if (Array.isArray(raw)) {
    return raw as AttendanceSummaryDetail[]
  }
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>
    for (const key of ['data', 'results', 'items', 'records', 'summaries']) {
      const v = o[key]
      if (Array.isArray(v)) {
        return v as AttendanceSummaryDetail[]
      }
    }
  }
  return []
}

function normalizeListResponse(raw: unknown, params: AttendanceSummaryListQuery): AttendanceSummaryListResponse {
  const data = extractSummaryRows(raw)
  let total = data.length
  let total_count = data.length

  let limit = params.limit
  let offset = params.offset
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const o = raw as Record<string, unknown>
    if (typeof o.total === 'number') total = o.total
    if (typeof o.total_count === 'number') total_count = o.total_count
    else if (typeof o.count === 'number') total_count = o.count
    if (typeof o.limit === 'number') limit = o.limit
    if (typeof o.offset === 'number') offset = o.offset
  }

  return {
    total,
    total_count,
    limit,
    offset,
    data,
  }
}

export const fetchAttendanceSummaries = async (params: AttendanceSummaryListQuery) => {
  const response = await authApi.get<unknown>('/attendance-summary/', {
    params: {
      month: params.month,
      year: params.year,
      limit: params.limit,
      offset: params.offset,
    },
  })
  return normalizeListResponse(response.data, params)
}

export const createAttendanceSummary = async (payload: AttendanceSummaryCreatePayload) => {
  const response = await authApi.post<AttendanceSummaryDetail>('/attendance-summary/', payload)
  return response.data
}

export const updateAttendanceSummary = async (id: number, payload: AttendanceSummaryCreatePayload) => {
  const response = await authApi.put<AttendanceSummaryDetail>(`/attendance-summary/${id}`, payload)
  return response.data
}

export const deleteAttendanceSummary = async (id: number) => {
  const response = await authApi.delete<{ success: boolean }>(`/attendance-summary/${id}`)
  return response.data
}
