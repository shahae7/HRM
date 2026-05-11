import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Formik } from 'formik'
import { z } from 'zod'
import { toast } from 'sonner'
import { AxiosError } from 'axios'
import { ROUTES } from '@/constant/routes'
import logo from '@/assets/vcw-logo.svg'
import {
  forgotPasswordRequest,
  resetForgotPasswordRequest,
  verifyForgotPasswordOtpRequest,
} from '@/services/authService'

type Step = 'email' | 'otp' | 'reset'

type EmailValues = {
  email: string
}

type OtpValues = {
  otp: string
}

type ResetValues = {
  password: string
  confirmPassword: string
}

const emailSchema = z.object({
  email: z.string().email('Enter a valid email'),
})

const otpSchema = z.object({
  otp: z.string().min(4, 'Enter the OTP').max(8, 'OTP looks too long'),
})

const resetSchema = z
  .object({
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

const ForgotPassword = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')

  const title =
    step === 'email' ? 'Reset your password' : step === 'otp' ? 'Enter your OTP' : 'Set new password'
  const description =
    step === 'email'
      ? 'Enter your email and we’ll send a reset OTP.'
      : step === 'otp'
        ? 'Enter the OTP sent to your email to continue.'
        : 'Create your new password.'

  const emailValidate = useMemo(() => {
    return (values: EmailValues) => {
      const result = emailSchema.safeParse(values)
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
            <h2 className="text-2xl font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-slate-500">{description}</p>

            {step === 'email' && (
              <Formik<EmailValues>
                initialValues={{ email }}
                enableReinitialize
                validate={emailValidate}
                onSubmit={async (values, { setSubmitting }) => {
                  try {
                    const data = await forgotPasswordRequest({ email: values.email.trim() })
                    const msg =
                      data?.message ||
                      (typeof data?.detail === 'string' ? data.detail : null) ||
                      'If the email exists, we sent you an OTP'

                    toast.success(msg)
                    setEmail(values.email.trim())
                    setStep('otp')
                  } catch (err) {
                    toast.error(formatApiError(err))
                  } finally {
                    setSubmitting(false)
                  }
                }}
              >
                {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
                  <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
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
                        className="w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm text-blue-950 placeholder:text-blue-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                        required
                        autoComplete="email"
                      />
                      {touched.email && errors.email && (
                        <p className="text-xs text-red-600">{errors.email}</p>
                      )}
                    </div>

                    <button
                      className="w-full rounded-xl bg-gradient-to-r from-blue-950 to-blue-900 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
                      type="submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Sending…' : 'Send OTP'}
                    </button>

                    <p className="mt-3 text-center text-xs text-slate-500">
                      Remembered it?{' '}
                      <Link className="font-semibold text-blue-950 hover:text-blue-900" to={ROUTES.signin}>
                        Sign in
                      </Link>
                    </p>
                  </form>
                )}
              </Formik>
            )}

            {step === 'otp' && (
              <Formik<OtpValues>
                initialValues={{ otp: '' }}
                validate={(values) => {
                  const result = otpSchema.safeParse(values)
                  if (result.success) return {}
                  const formErrors: Record<string, string> = {}
                  for (const issue of result.error.issues) {
                    const key = issue.path[0] as string
                    if (!formErrors[key]) formErrors[key] = issue.message
                  }
                  return formErrors
                }}
                onSubmit={async (values, { setSubmitting }) => {
                  try {
                    const data = await verifyForgotPasswordOtpRequest({
                      email,
                      otp: values.otp.trim(),
                    })

                    const msg =
                      data?.message ||
                      (typeof data?.detail === 'string' ? data.detail : null) ||
                      'OTP verified'
                    toast.success(msg)
                    setStep('reset')
                  } catch (err) {
                    toast.error(formatApiError(err))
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
                        value={email}
                        disabled
                        className="w-full cursor-not-allowed rounded-xl border border-blue-100 bg-slate-50 px-4 py-3 text-sm text-slate-700"
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="otp" className="text-sm font-medium">
                        OTP
                      </label>
                      <input
                        id="otp"
                        name="otp"
                        type="text"
                        inputMode="numeric"
                        placeholder="123456"
                        value={values.otp}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className="w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm tracking-widest text-blue-950 placeholder:text-blue-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                        required
                        autoComplete="one-time-code"
                      />
                      {touched.otp && errors.otp && <p className="text-xs text-red-600">{errors.otp}</p>}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setStep('email')}
                        className="w-1/2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-950 shadow-sm transition hover:bg-blue-50"
                      >
                        Back
                      </button>
                      <button
                        className="w-1/2 rounded-xl bg-gradient-to-r from-blue-950 to-blue-900 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
                        type="submit"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? 'Verifying…' : 'Verify OTP'}
                      </button>
                    </div>

                    <p className="mt-2 text-center text-xs text-slate-500">
                      Remembered it?{' '}
                      <Link className="font-semibold text-blue-950 hover:text-blue-900" to={ROUTES.signin}>
                        Sign in
                      </Link>
                    </p>
                  </form>
                )}
              </Formik>
            )}

            {step === 'reset' && (
              <Formik<ResetValues>
                initialValues={{ password: '', confirmPassword: '' }}
                validate={(values) => {
                  const result = resetSchema.safeParse(values)
                  if (result.success) return {}
                  const formErrors: Record<string, string> = {}
                  for (const issue of result.error.issues) {
                    const key = issue.path[0] as string
                    if (!formErrors[key]) formErrors[key] = issue.message
                  }
                  return formErrors
                }}
                onSubmit={async (values, { setSubmitting }) => {
                  try {
                    await resetForgotPasswordRequest({
                      email,
                      password: values.password,
                      confirm_password: values.confirmPassword,
                    })
                    toast.success('Password updated successfully')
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
                  <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
                    <div className="space-y-2">
                      <label htmlFor="email" className="text-sm font-medium">
                        Email
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={email}
                        disabled
                        className="w-full cursor-not-allowed rounded-xl border border-blue-100 bg-slate-50 px-4 py-3 text-sm text-slate-700"
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="password" className="text-sm font-medium">
                        New password
                      </label>
                      <input
                        id="password"
                        name="password"
                        type="password"
                        placeholder="Create a password"
                        value={values.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className="w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                        required
                        autoComplete="new-password"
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
                        className="w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                        required
                        autoComplete="new-password"
                      />
                      {touched.confirmPassword && errors.confirmPassword && (
                        <p className="text-xs text-red-600">{errors.confirmPassword}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setStep('otp')}
                        className="w-1/2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-950 shadow-sm transition hover:bg-blue-50"
                      >
                        Back
                      </button>
                      <button
                        className="w-1/2 rounded-xl bg-gradient-to-r from-blue-950 to-blue-900 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
                        type="submit"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? 'Updating…' : 'Update password'}
                      </button>
                    </div>
                  </form>
                )}
              </Formik>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}

export default ForgotPassword
