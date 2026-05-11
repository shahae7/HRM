import Overview from './Overview'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const dashboardRoutes: ModuleRoute[] = [
  {
    path: ROUTES.dashboard,
    element: <Overview />,
    label: 'Overview',
    nav: true,
    roles: ['ADMIN'],
  },
]
