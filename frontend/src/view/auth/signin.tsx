import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Formik } from 'formik'
import { z } from 'zod'
import { toast } from 'sonner'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { login } from '@/features/auth/authSlice'
import { ROUTES } from '@/constant/routes'
import logo from '@/assets/vcw-logo.svg'

type SigninValues = {
  email: string
  password: string
}

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

const Signin = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { status, error } = useAppSelector((state) => state.auth)
  const [showPassword, setShowPassword] = useState(false)

  const validate = useMemo(() => {
    return (values: SigninValues) => {
      const result = schema.safeParse(values)
      if (result.success) return {}

      const formErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        const key = issue.path[0] as string
        if (!formErrors[key]) {
          formErrors[key] = issue.message
        }
      }
      return formErrors
    }
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 text-blue-950">
      <div className="grid min-h-screen lg:grid-cols-[420px_1fr]">
        <aside className="relative flex items-center justify-center bg-blue-950">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.25),transparent_60%)]" />
          <div className="relative">
            <div className="absolute inset-0 -z-10 rounded-full bg-blue-400/40 blur-3xl" />
            <img
              src={logo}
              alt="VCW logo"
              className="relative h-32 w-32 rounded-full bg-white p-2 shadow-2xl ring-4 ring-white/20 animate-[float_6s_ease-in-out_infinite]"
            />
          </div>
        </aside>

        <main className="flex items-center justify-center px-6 py-10">
          <section className="w-full max-w-md rounded-3xl border border-blue-100 bg-white/90 p-8 shadow-2xl backdrop-blur animate-[fadeUp_0.6s_ease-out]">
            <h2 className="text-2xl font-semibold">Welcome back</h2>
            <p className="mt-2 text-sm text-slate-500">Sign in to manage your HR operations.</p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
                {error}
              </div>
            )}

            <Formik<SigninValues>
              initialValues={{ email: '', password: '' }}
              validate={validate}
              onSubmit={async (values, { setSubmitting }) => {
                try {
                  const result = await dispatch(login(values)).unwrap()
                  toast.success('Signed in successfully')
                  const role = result?.user?.role
                  if (role === 'EMPLOYEE') {
                    navigate(ROUTES.employees, { replace: true })
                  } else {
                    navigate(ROUTES.dashboard, { replace: true })
                  }
                } catch (err: any) {
                  toast.error(err?.message || 'Login failed')
                } finally {
                  setSubmitting(false)
                }
              }}
            >
              {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
                <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
                  <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-medium">
                      Email
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="you@company.com"
                      value={values.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className="w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm text-blue-950 placeholder:text-blue-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                      required
                    />
                    {touched.email && errors.email && (
                      <p className="text-xs text-red-600">{errors.email}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="password" className="text-sm font-medium">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="********"
                        value={values.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className="w-full rounded-xl border border-blue-200 bg-white px-4 py-3 pr-12 text-sm text-blue-950 placeholder:text-blue-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            className="h-5 w-5"
                          >
                            <path d="M3 3l18 18" />
                            <path d="M10.58 10.58a3 3 0 004.24 4.24" />
                            <path d="M9.88 5.08A10.94 10.94 0 0112 5c5 0 9.27 3.11 11 7-0.62 1.4-1.53 2.67-2.65 3.73" />
                            <path d="M6.08 6.08C4.18 7.36 2.77 9.05 2 11c1.73 3.89 6 7 10 7 1.16 0 2.28-0.21 3.32-0.6" />
                          </svg>
                        ) : (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            className="h-5 w-5"
                          >
                            <path d="M1.5 12S5.5 5.5 12 5.5 22.5 12 22.5 12 18.5 18.5 12 18.5 1.5 12 1.5 12z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {touched.password && errors.password && (
                      <p className="text-xs text-red-600">{errors.password}</p>
                    )}
                  </div>

                  <button
                    className="w-full rounded-xl bg-gradient-to-r from-blue-950 to-blue-900 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
                    type="submit"
                    disabled={status === 'loading' || isSubmitting}
                  >
                    {status === 'loading' ? 'Signing in...' : 'Sign in'}
                  </button>

                  <p className="mt-3 text-right text-xs text-slate-500">
                    <Link className="font-semibold text-blue-950 hover:text-blue-900" to={ROUTES.forgotPassword}>
                      Forgot password?
                    </Link>
                  </p>
                </form>
              )}
            </Formik>

            <p className="mt-6 text-sm text-slate-500">
              New here?{' '}
              <Link className="font-semibold text-blue-950 hover:text-blue-900" to={ROUTES.signup}>
                Create an account
              </Link>
            </p>
          </section>
        </main>
      </div>
    </div>
  )
}

export default Signin

