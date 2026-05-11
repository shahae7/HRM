import Stack from './Stack'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const stackRoutes: ModuleRoute[] = [
  {
    path: ROUTES.stack,
    element: <Stack />,
    label: 'Stack',
    nav: true,
    roles: ['ADMIN'],
  },
]
