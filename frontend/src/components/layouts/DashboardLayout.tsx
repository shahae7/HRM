import { NavLink, Outlet } from 'react-router-dom'
import { useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { logout } from '@/features/auth/authSlice'
import logo from '@/assets/vcw-logo.svg'
import { ROUTES } from '@/constant/routes'
import { getNavRoutesForRole } from '@/view/modules/routes'

const linkBase =
  'rounded-full px-4 py-2 text-sm font-medium transition text-blue-100/80 hover:bg-blue-900 hover:text-white'

const DashboardLayout = () => {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const navRoutes = getNavRoutesForRole(user?.role ?? null)
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="h-screen overflow-hidden bg-gradient-to-br from-blue-50 via-white to-blue-100 text-blue-950">
      <header className="z-30 bg-gradient-to-r from-blue-950 via-blue-900 to-blue-950 shadow-lg">
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <img src={logo} alt="VCW logo" className="h-10 w-10 rounded-full bg-white p-1" />
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-blue-200">VCW HRM</p>
              <p className="text-sm font-semibold text-white">Dashboard</p>
            </div>
          </div>

          <nav className="flex min-w-0 flex-wrap items-center justify-center gap-2 rounded-full bg-white/10 px-2 py-1">
            {navRoutes.map((route) => (
              <NavLink
                key={route.path as string}
                to={route.path as string}
                end
                className={({ isActive }) =>
                  `${linkBase} ${isActive ? 'bg-white text-blue-950' : ''}`
                }
              >
                {route.label}
              </NavLink>
            ))}
          </nav>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-blue-900/60 bg-blue-900/40 text-blue-50 transition hover:bg-blue-800 hover:text-white"
              aria-label="User menu"
            >
              <span className="text-sm font-semibold">{(user?.firstname ?? 'U').slice(0, 1).toUpperCase()}</span>
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-40 rounded-xl border border-blue-100 bg-white py-2 text-sm text-blue-950 shadow-xl">
                <NavLink
                  to={ROUTES.users}
                  className="block px-4 py-2 hover:bg-blue-50"
                  onClick={() => setMenuOpen(false)}
                >
                  Profile
                </NavLink>
                <button
                  onClick={() => {
                    setMenuOpen(false)
                    dispatch(logout())
                  }}
                  className="block w-full px-4 py-2 text-left hover:bg-blue-50"
                  type="button"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="h-[calc(100vh-72px)] overflow-hidden px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}

export default DashboardLayout
