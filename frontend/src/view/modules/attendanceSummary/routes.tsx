import AttendanceSummary from './AttendanceSummary'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const attendanceSummaryRoutes: ModuleRoute[] = [
  {
    path: ROUTES.attendanceSummary,
    element: <AttendanceSummary />,
    label: 'Attendance Summary',
    nav: true,
    roles: ['ADMIN'],
  },
]
