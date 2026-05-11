import { Navigate, Outlet } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { ROUTES } from '@/constant/routes'

const ProtectedLayout = () => {
  const token = useAppSelector((state) => state.auth.accessToken)

  if (!token) {
    return <Navigate to={ROUTES.signin} replace />
  }

  return <Outlet />
}

export default ProtectedLayout

