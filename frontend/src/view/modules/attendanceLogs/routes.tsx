import AttendanceLogs from './AttendanceLogs'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const attendanceLogsRoutes: ModuleRoute[] = [
  {
    path: ROUTES.attendanceLogs,
    element: <AttendanceLogs />,
    label: 'Attendance Logs',
    nav: true,
    roles: ['ADMIN'],
  },
]
