import Employees from './Employees'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const employeeRoutes: ModuleRoute[] = [
  {
    path: ROUTES.employees,
    element: <Employees />,
    label: 'Employees',
    nav: true,
    roles: ['ADMIN'],
  },
]
