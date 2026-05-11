/** POST body — server assigns `id` and `created_by`. */
export type AttendanceSummaryCreatePayload = {
  date: string
  present_count: number
  absent_count: number
  wfh_count: number
}

/** Single record returned from POST / GET list items. */
export type AttendanceSummaryDetail = AttendanceSummaryCreatePayload & {
  id: number
  created_by: number
}

/** Query string for GET /attendance-summary/?month=&year=&limit=&offset= */
export type AttendanceSummaryListQuery = {
  month: number
  year: number
  limit: number
  offset: number
}

export type AttendanceSummaryListResponse = {
  total: number
  total_count: number
  limit: number
  offset: number
  data: AttendanceSummaryDetail[]
}

export type AttendanceSummaryState = {
  list: AttendanceSummaryDetail[]
  listStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  listError: string | null
  listQuery: AttendanceSummaryListQuery
  selectedId: number | null
  lastCreated: AttendanceSummaryDetail | null
  mutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  mutationError: string | null
}
