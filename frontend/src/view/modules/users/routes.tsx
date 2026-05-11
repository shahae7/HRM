import Users from './users'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const usersRoutes: ModuleRoute[] = [
  {
    path: ROUTES.users,
    element: <Users />,
    label: 'Users',
    nav: false,
  },
]
