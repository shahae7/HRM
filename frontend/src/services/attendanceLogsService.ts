import authApi from '@/api/authApi'

export type AttendanceLogRow = Record<string, unknown>

function normalizeListResponse(raw: unknown): AttendanceLogRow[] {
  if (Array.isArray(raw)) return raw as AttendanceLogRow[]
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>
    for (const key of ['data', 'results', 'items', 'records', 'logs', 'attendance_logs', 'attendanceLogs']) {
      const v = o[key]
      if (Array.isArray(v)) return v as AttendanceLogRow[]
    }
  }
  return []
}

/**
 * GET /attendance/logs/me (employee-specific)
 * If your backend uses a different endpoint, tell me and I'll adjust.
 */
export const fetchMyAttendanceLogs = async (): Promise<AttendanceLogRow[]> => {
  const response = await authApi.get<unknown>('/attendance/logs/me')
  return normalizeListResponse(response.data)
}

/**
 * GET /attendance/logs/ (admin-specific)
 * If your backend uses a different endpoint, tell me and I'll adjust.
 */
export const fetchAttendanceLogs = async (): Promise<AttendanceLogRow[]> => {
  const response = await authApi.get<unknown>('/attendance/logs/')
  return normalizeListResponse(response.data)
}



