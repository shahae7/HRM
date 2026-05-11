import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Formik } from 'formik'
import { z } from 'zod'
import { toast } from 'sonner'
import { AxiosError } from 'axios'
import { ROUTES } from '@/constant/routes'
import logo from '@/assets/vcw-logo.svg'
import { sendSignupOtp } from '@/services/authService'

type OtpFormValues = {
  email: string
}

const schema = z.object({
  email: z.string().email('Enter a valid email'),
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

const SignupOtp = () => {
  const navigate = useNavigate()
  const [sentMessage, setSentMessage] = useState<string | null>(null)

  const validate = useMemo(() => {
    return (values: OtpFormValues) => {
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
          <section className="w-full max-w-md rounded-3xl border border-blue-100 bg-white/90 p-8 shadow-2xl backdrop-blur">
            <h2 className="text-2xl font-semibold">Sign up — verify email</h2>
            <p className="mt-2 text-sm text-slate-500">
              We&apos;ll send a one-time code to your work email.
            </p>

            {sentMessage && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
                {sentMessage}
              </div>
            )}

            <Formik<OtpFormValues>
              initialValues={{ email: '' }}
              validate={validate}
              onSubmit={async (values, { setSubmitting }) => {
                setSentMessage(null)
                try {
                  const data = await sendSignupOtp({ email: values.email.trim() })
                  const msg =
                    data.message ||
                    (typeof data.detail === 'string' ? data.detail : null) ||
                    'Check your inbox for the OTP.'
                  setSentMessage(msg)
                  toast.success('OTP sent')
                  navigate(ROUTES.verifySignupOtp, { state: { email: values.email.trim() } })
                } catch (err) {
                  toast.error(formatApiError(err))
                } finally {
                  setSubmitting(false)
                }
              }}
            >
              {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
                <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
                  <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-medium">
                      Work email
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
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

                  <button
                    className="w-full rounded-xl bg-blue-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:opacity-60"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Sending…' : 'Send OTP'}
                  </button>
                </form>
              )}
            </Formik>

            <p className="mt-6 text-sm text-slate-500">
              <Link className="font-semibold text-blue-950 hover:text-blue-900" to={ROUTES.signup}>
                Back to sign up
              </Link>
              {' · '}
              <Link className="font-semibold text-blue-950 hover:text-blue-900" to={ROUTES.verifySignupOtp}>
                Already have a code?
              </Link>
              {' · '}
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

export default SignupOtp
