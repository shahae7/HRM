import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { loadDashboard } from '@/features/dashboard/dashboardSlice'
import { toast } from 'sonner'
import { checkIn, checkOut, type AttendanceLocationPayload } from '@/services/attendanceService'

const Overview = () => {
  const dispatch = useAppDispatch()
  const { snapshot, status, error } = useAppSelector((state) => state.dashboard)
  const authUser = useAppSelector((state) => state.auth.user)
  const role = authUser?.role ?? null
  const isEmployee = (role ?? '').trim().toUpperCase() === 'EMPLOYEE'
  const [loadingAction, setLoadingAction] = useState<'check_in' | 'check_out' | null>(null)
  const googleMapsApiKey = import.meta.env.VITE_REACT_APP_GOOGLE_MAPS_API_KEY as string | undefined

  useEffect(() => {
    dispatch(loadDashboard())
  }, [dispatch])

  const safe = (n: number | undefined) => (n == null ? '—' : String(n))

  type ApiErrorShape = {
    response?: { data?: { detail?: string } }
    message?: string
  }

  const getCurrentLatLng = async () => {
    if (!('geolocation' in navigator)) {
      throw new Error('Geolocation is not supported in this browser')
    }

    return new Promise<{ latitude: number; longitude: number }>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          }),
        (geoError) => reject(geoError),
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      )
    })
  }

  const getAddressLines = async (latitude: number, longitude: number) => {
    if (!googleMapsApiKey) {
      return { address_line1: '', address_line2: '' }
    }

    try {
      const formatted = await (async () => {
        const controller = new AbortController()
        const timeout = window.setTimeout(() => controller.abort(), 10000)
        try {
          const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(
            `${latitude},${longitude}`
          )}&key=${encodeURIComponent(googleMapsApiKey)}`
          const res = await fetch(url, { signal: controller.signal })
          const data = (await res.json()) as {
            status?: string
            results?: Array<{ formatted_address?: string }>
          }
          if (data.status === 'OK' && data.results?.[0]?.formatted_address) {
            return data.results[0].formatted_address
          }
          return null
        } finally {
          window.clearTimeout(timeout)
        }
      })()

      if (!formatted) return { address_line1: '', address_line2: '' }

      // Split formatted address into 2 lines.
      const parts = formatted
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)

      return {
        address_line1: parts[0] ?? '',
        address_line2: parts.slice(1, 3).join(', '),
      }
    } catch {
      return { address_line1: '', address_line2: '' }
    }
  }

  const getCurrentLocationPayload = async (): Promise<AttendanceLocationPayload> => {
    const { latitude, longitude } = await getCurrentLatLng()
    const { address_line1, address_line2 } = await getAddressLines(latitude, longitude)
    return { latitude, longitude, address_line1, address_line2 }
  }

  const handleCheckIn = async () => {
    if (loadingAction) return

    setLoadingAction('check_in')
    try {
      const location = await getCurrentLocationPayload()
      await checkIn({ location })
      toast.success('Checked in successfully')
      dispatch(loadDashboard())
    } catch (e) {
      const err = e as ApiErrorShape
      const message = err?.response?.data?.detail || err?.message || 'Check-in failed'
      toast.error(message)
    } finally {
      setLoadingAction(null)
    }
  }

  const handleCheckOut = async () => {
    if (loadingAction) return

    setLoadingAction('check_out')
    try {
      const location = await getCurrentLocationPayload()
      await checkOut({ location })
      toast.success('Checked out successfully')
      dispatch(loadDashboard())
    } catch (e) {
      const err = e as ApiErrorShape
      const message = err?.response?.data?.detail || err?.message || 'Check-out failed'
      toast.error(message)
    } finally {
      setLoadingAction(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Overview</h1>
        <p className="mt-2 text-sm text-blue-200">
          Snapshot of your workforce health and daily operations.
        </p>
        {isEmployee && (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
              onClick={handleCheckIn}
              disabled={loadingAction === 'check_in'}
            >
              Check In
            </button>
            <button
              type="button"
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-500"
              onClick={handleCheckOut}
              disabled={loadingAction === 'check_out'}
            >
              Check Out
            </button>
          </div>
        )}
        {snapshot?.date && (
          <p className="mt-1 text-xs text-blue-300">Data for {snapshot.date}</p>
        )}
      </div>

      {status === 'loading' && <p className="text-sm text-blue-200">Loading dashboard…</p>}
      {error && <p className="text-sm text-red-300">{error}</p>}

      {snapshot && status === 'succeeded' && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { label: 'Total employees', value: safe(snapshot.total_employees) },
              { label: 'WFH today', value: safe(snapshot.wfh_today) },
              { label: 'On leave today', value: safe(snapshot.leave_today) },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-blue-950 text-white ring-1 ring-blue-900/60 p-5 shadow-xl transition hover:-translate-y-0.5 hover:shadow-2xl"
              >
                <p className="text-xs uppercase tracking-[0.2em] text-blue-200">{item.label}</p>
                <p className="mt-4 text-2xl font-semibold">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-blue-950 text-white ring-1 ring-blue-900/60 p-6 shadow-xl">
            <h2 className="text-lg font-semibold">Check-ins</h2>
            <p className="mt-2 text-sm text-blue-200">Per employee for {snapshot.date}.</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm text-blue-200">
                <thead>
                  <tr className="border-b border-blue-900 text-xs uppercase tracking-wide text-blue-300">
                    <th className="pb-3 pr-4 font-medium">Employee</th>
                    <th className="pb-3 pr-4 font-medium">Email</th>
                    <th className="pb-3 font-medium text-right">Check-in count</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.check_ins?.length ? (
                    snapshot.check_ins.map((row) => (
                      <tr
                        key={row.employee_id}
                        className="border-b border-blue-900/60 last:border-0"
                      >
                        <td className="py-3 pr-4 font-medium text-white">{row.employee_name}</td>
                        <td className="py-3 pr-4">{row.employee_email}</td>
                        <td className="py-3 text-right font-semibold text-white">
                          {row.check_in_count}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="py-4 text-blue-300">
                        No check-in rows for this date.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default Overview
