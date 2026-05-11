import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Formik } from 'formik'
import { z } from 'zod'
import { toast } from 'sonner'
import { AxiosError } from 'axios'
import { ROUTES } from '@/constant/routes'
import logo from '@/assets/vcw-logo.svg'
import { setPasswordRequest } from '@/services/authService'

type SetPasswordValues = {
  firstname: string
  lastname: string
  email: string
  password: string
  confirmPassword: string
}

const schema = z
  .object({
    firstname: z.string().min(1, 'First name is required'),
    lastname: z.string().min(1, 'Last name is required'),
    email: z.string().email('Enter a valid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

function formatApiError(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) {
      return detail
        .map((item: { msg?: string }) => item?.msg)
        .filter(Boolean)
        .join(', ')
    }
  }
  if (error instanceof Error) return error.message
  return 'Something went wrong'
}

const SetPassword = () => {
  const navigate = useNavigate()

  const validate = useMemo(() => {
    return (values: SetPasswordValues) => {
      const result = schema.safeParse(values)
      if (result.success) return {}
      const formErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        const key = issue.path[0] as string
        if (!formErrors[key]) formErrors[key] = issue.message
      }
      return formErrors
    }
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="grid min-h-screen lg:grid-cols-[420px_1fr]">
        <aside className="relative flex items-center justify-center bg-blue-950">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08),transparent_60%)]" />
          <div className="relative">
            <div className="absolute inset-0 -z-10 rounded-full bg-blue-500/30 blur-2xl" />
            <img
              src={logo}
              alt="VCW logo"
              className="relative h-32 w-32 rounded-full bg-white p-2 shadow-xl animate-[float_6s_ease-in-out_infinite]"
            />
          </div>
        </aside>

        <main className="flex items-center justify-center px-6 py-10">
          <section className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
            <h2 className="text-2xl font-semibold">Create your account</h2>
            <p className="mt-2 text-sm text-slate-500">Set your password to complete signup.</p>

            <Formik<SetPasswordValues>
              initialValues={{
                firstname: '',
                lastname: '',
                email: '',
                password: '',
                confirmPassword: '',
              }}
              validate={validate}
              onSubmit={async (values, { setSubmitting }) => {
                try {
                  await setPasswordRequest({
                    first_name: values.firstname.trim(),
                    last_name: values.lastname.trim(),
                    email: values.email.trim(),
                    password: values.password,
                    confirm_password: values.confirmPassword,
                  })
                  toast.success('Account created successfully')
                  navigate(ROUTES.signin, { replace: true })
                } catch (err) {
                  toast.error(formatApiError(err))
                } finally {
                  setSubmitting(false)
                }
              }}
            >
              {({
                values,
                errors,
                touched,
                handleChange,
                handleBlur,
                handleSubmit,
                isSubmitting,
              }) => (
                <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label htmlFor="firstname" className="text-sm font-medium">
                        First name
                      </label>
                      <input
                        id="firstname"
                        name="firstname"
                        type="text"
                        placeholder="Buvanesh"
                        value={values.firstname}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                      />
                      {touched.firstname && errors.firstname && (
                        <p className="text-xs text-red-600">{errors.firstname}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="lastname" className="text-sm font-medium">
                        Last name
                      </label>
                      <input
                        id="lastname"
                        name="lastname"
                        type="text"
                        placeholder="Raj"
                        value={values.lastname}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                      />
                      {touched.lastname && errors.lastname && (
                        <p className="text-xs text-red-600">{errors.lastname}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-medium">
                      Work email
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="you@company.com"
                      value={values.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                    />
                    {touched.email && errors.email && (
                      <p className="text-xs text-red-600">{errors.email}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="password" className="text-sm font-medium">
                      Password
                    </label>
                    <input
                      id="password"
                      name="password"
                      type="password"
                      placeholder="Create a password"
                      value={values.password}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                    />
                    {touched.password && errors.password && (
                      <p className="text-xs text-red-600">{errors.password}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="confirmPassword" className="text-sm font-medium">
                      Confirm password
                    </label>
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      placeholder="Re-enter password"
                      value={values.confirmPassword}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                    />
                    {touched.confirmPassword && errors.confirmPassword && (
                      <p className="text-xs text-red-600">{errors.confirmPassword}</p>
                    )}
                  </div>

                  <button
                    className="w-full rounded-xl bg-blue-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:opacity-60"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Creating…' : 'Create account'}
                  </button>
                </form>
              )}
            </Formik>

            <p className="mt-6 text-sm text-slate-500">
              <Link className="font-semibold text-blue-950 hover:text-blue-900" to={ROUTES.signupOtp}>
                Sign up with email OTP
              </Link>
              <span className="mx-2 text-slate-300">·</span>
              Already have access?{' '}
              <Link className="font-semibold text-blue-950 hover:text-blue-900" to={ROUTES.signin}>
                Sign in
              </Link>
            </p>
          </section>
        </main>
      </div>
    </div>
  )
}

export default SetPassword
