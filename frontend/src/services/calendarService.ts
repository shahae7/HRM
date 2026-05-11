import authApi from '@/api/authApi'

export type CalendarDay = {
  date: string
  status: string
  min_required_hours: number
  leave_type?: string
  leave_description?: string
  // Optional attendance times (if backend provides them with /calendar/).
  check_in_time?: string | number | null
  check_out_time?: string | number | null
  check_in?: string | number | null
  check_out?: string | number | null
  check_in_at?: string | number | null
  check_out_at?: string | number | null
}

export type CalendarResponse = {
  data: CalendarDay[]
}

export const fetchCalendar = async (params: { month: number; year: number; employee_id?: number | null }) => {
  const response = await authApi.get<CalendarResponse>('/calendar/', { params })
  return response.data
}
