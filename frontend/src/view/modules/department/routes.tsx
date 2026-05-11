import type { RouteObject } from 'react-router-dom'
import Department from './Department'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const departmentRoutes: ModuleRoute[] = [
  {
    path: ROUTES.department,
    element: <Department />,
    label: 'Department',
    nav: true,
    roles: ['ADMIN'],
  },
]

export default departmentRoutes as RouteObject[]
