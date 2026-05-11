import { Navigate, Route, Routes } from 'react-router-dom'
import Signin from '@/view/auth/signin'
import Signup from '@/view/auth/signup'
import SignupOtp from '@/view/auth/signupotp'
import VerifySignupOtp from '@/view/auth/verifysignupotp'
import ForgotPassword from '@/view/auth/forgotpassword'
import { ROUTES } from '@/constant/routes'
import PublicLayout from '@/components/layouts/PublicLayout'
import ProtectedLayout from '@/components/layouts/ProtectedLayout'
import DashboardLayout from '@/components/layouts/DashboardLayout'
import { getRoutesForRole } from '@/view/modules/routes'
import { useAppSelector } from '@/app/hooks'

function App() {
  const role = useAppSelector((state) => state.auth.user?.role ?? null)
  const routes = getRoutesForRole(role)

  return (
    <Routes>
      <Route path="/" element={<Navigate to={ROUTES.signin} replace />} />

      <Route element={<PublicLayout />}>
        <Route path={ROUTES.signin} element={<Signin />} />
        <Route path={ROUTES.signup} element={<Signup />} />
        <Route path={ROUTES.forgotPassword} element={<ForgotPassword />} />
        <Route path={ROUTES.signupOtp} element={<SignupOtp />} />
        <Route path={ROUTES.verifySignupOtp} element={<VerifySignupOtp />} />
      </Route>

      <Route element={<ProtectedLayout />}>
        <Route element={<DashboardLayout />}>
          {routes.map((route) => (
            <Route key={route.path as string} path={route.path} element={route.element} />
          ))}
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
