export type DashboardCheckIn = {
  employee_id: number
  employee_name: string
  employee_email: string
  check_in_count: number
}

/** GET /dashboard response */
export type DashboardSnapshot = {
  date: string
  total_employees: number
  wfh_today: number
  leave_today: number
  check_ins: DashboardCheckIn[]
}

export type DashboardState = {
  snapshot: DashboardSnapshot | null
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null
}
