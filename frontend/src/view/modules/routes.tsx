import type { RouteObject } from 'react-router-dom'
import { ROUTES } from '@/constant/routes'

import Attendance from './attendance/Attendance'
import AttendanceLogs from './attendanceLogs/AttendanceLogs'
import AttendanceSummary from './attendanceSummary/AttendanceSummary'
import Department from './department/Department'
import Employees from './employees/Employees'
import Holiday from './holidays/holiday'
import LeaveApply from './leave/leave'
import Overview from './dashboard/Overview'
import WorkFromHome from './workfromhome/workfromhome'
import Stack from './stack/Stack'
import Users from './users/users'

export type ModuleRoute = RouteObject & {
  label?: string
  nav?: boolean
  roles?: string[]
}

export const moduleRoutes: ModuleRoute[] = [
  {
    path: ROUTES.dashboard,
    element: <Overview />,
    label: 'Overview',
    nav: true,
    roles: ['ADMIN', 'EMPLOYEE'],
  },
  {
    path: ROUTES.employees,
    element: <Employees />,
    label: 'Employees',
    nav: true,
    roles: ['ADMIN'],
  },
  {
    path: ROUTES.attendance,
    element: <Attendance />,
    label: 'Attendance',
    nav: true,
    roles: ['ADMIN'],
  },
  {
    path: ROUTES.department,
    element: <Department />,
    label: 'Department',
    nav: true,
    roles: ['ADMIN'],
  },
  {
    path: ROUTES.stack,
    element: <Stack />,
    label: 'Stack',
    nav: true,
    roles: ['ADMIN'],
  },
  {
    path: ROUTES.attendanceSummary,
    element: <AttendanceSummary />,
    label: 'Attendance Summary',
    nav: true,
    roles: ['ADMIN'],
  },
  {
    path: ROUTES.attendanceLogs,
    element: <AttendanceLogs />,
    label: 'Attendance Logs',
    nav: true,
    roles: ['ADMIN' ,'EMPLOYEE'],
  },
  {
    path: ROUTES.holidays,
    element: <Holiday />,
    label: 'Holidays',
    nav: true,
    roles: ['ADMIN','EMPLOYEE'],
  },
  {
    path: ROUTES.leaves,
    element: <LeaveApply />,
    label: 'Leave',
    nav: true,
    roles: ['ADMIN', 'EMPLOYEE'],
  },
  {
    path: ROUTES.users,
    element: <Users />,
    label: 'Users',
    nav: false,
  },
  {
    path: ROUTES.workfromhome,
    element: <WorkFromHome />,
    label: 'Work From Home',
    nav: true,
    roles: ['ADMIN', 'EMPLOYEE'],
  },
]

export const getRoutesForRole = (role?: string | null) => {
  return moduleRoutes.filter((route) => !route.roles || (role && route.roles.includes(role)))
}

export const getNavRoutesForRole = (role?: string | null) => {
  return getRoutesForRole(role).filter((route) => route.nav && route.label && route.path)
}
