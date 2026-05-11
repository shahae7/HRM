import WorkFromHome from './workfromhome'
import { ROUTES } from '@/constant/routes'
import type { ModuleRoute } from '../routes'

export const workFromHomeRoutes: ModuleRoute[] = [
  {
    path: ROUTES.workfromhome,
    element: <WorkFromHome />,
    label: 'Work From Home',
    nav: true,
  },
]
