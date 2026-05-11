import type { ReactElement } from 'react'
import { Navigate } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { ROUTES } from '@/constant/routes'

type Props = {
  children: ReactElement
}

const RequireAuth = ({ children }: Props) => {
  const token = useAppSelector((state) => state.auth.accessToken)

  if (!token) {
    return <Navigate to={ROUTES.signin} replace />
  }

  return children
}

export default RequireAuth

