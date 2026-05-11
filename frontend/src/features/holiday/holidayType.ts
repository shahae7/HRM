/** POST /holidays/ body — backend expects `title` and `date`. */
export type HolidayCreatePayload = {
  title: string
  date: string
}

export type HolidayDetail = HolidayCreatePayload & {
  id: number
  created_by?: number
}

export type HolidayListQuery = {
  month: number
  year: number
  limit: number
  offset: number
}

export type HolidayListResponse = {
  total: number
  total_count: number
  limit: number
  offset: number
  data: HolidayDetail[]
}

export type HolidayState = {
  list: HolidayDetail[]
  listStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  listError: string | null
  listQuery: HolidayListQuery
  selectedId: number | null
  lastCreated: HolidayDetail | null
  mutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  mutationError: string | null
}
