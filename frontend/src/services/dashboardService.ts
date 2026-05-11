import authApi from '@/api/authApi'
import type { DashboardSnapshot } from '@/features/dashboard/dashboardType'

export const fetchDashboard = async () => {
  const response = await authApi.get<DashboardSnapshot>('/dashboard')
  return response.data
}
