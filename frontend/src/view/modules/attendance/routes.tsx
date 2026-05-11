import Attendance from './Attendance'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const attendanceRoutes: ModuleRoute[] = [
  {
    path: ROUTES.attendance,
    element: <Attendance />,
    label: 'Attendance',
    nav: true,
    roles: ['ADMIN'],
  },
]
