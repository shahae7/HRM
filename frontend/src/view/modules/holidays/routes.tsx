import Holiday from './holiday'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const holidayRoutes: ModuleRoute[] = [
  {
    path: ROUTES.holidays,
    element: <Holiday />,
    label: 'Holidays',
    nav: true,
    roles: ['ADMIN'],
  },
]
