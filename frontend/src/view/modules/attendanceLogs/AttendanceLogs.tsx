import { useEffect, useMemo, useState } from 'react'
import { useAppSelector } from '@/app/hooks'
import { toast } from 'sonner'
import { fetchAttendanceLogs, fetchMyAttendanceLogs, type AttendanceLogRow } from '@/services/attendanceLogsService'

const AttendanceLogs = () => {
  const authUser = useAppSelector((state) => state.auth.user)
  const role = authUser?.role ?? null
  const isEmployee = (role ?? '').trim().toUpperCase() === 'EMPLOYEE'

  const [loading, setLoading] = useState(false)
  const [logs, setLogs] = useState<AttendanceLogRow[]>([])

  useEffect(() => {
    let isMounted = true

    const load = async () => {
      setLoading(true)
      try {
        const data = isEmployee ? await fetchMyAttendanceLogs() : await fetchAttendanceLogs()
        if (isMounted) setLogs(data)
      } catch (e) {
        const err = e as { message?: string; response?: { data?: { detail?: string } } }
        toast.error(err?.response?.data?.detail || err?.message || 'Failed to load attendance logs')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [isEmployee])

  const rows = useMemo(() => {
    const getFirstString = (row: AttendanceLogRow, keys: string[]) => {
      for (const k of keys) {
        const v = row[k]
        if (typeof v === 'string') return v
      }
      return ''
    }

    return logs.map((row) => {
      const employeeName =
        getFirstString(row, ['employee_name', 'employeeName', 'name']) ||
        (typeof row.employee === 'string' ? row.employee : '')

      const checkIn =
        getFirstString(row, ['check_in_time', 'check_in_at', 'check_in', 'checkin_time', 'check_in_time_str']) ||
        ''
      const checkOut =
        getFirstString(row, ['check_out_time', 'check_out_at', 'check_out', 'checkout_time', 'check_out_time_str']) ||
        ''

      const status =
        checkOut ? 'Checked out' : checkIn ? 'Checked in' : '—'

      return {
        employeeName: employeeName || 'Employee',
        checkIn,
        checkOut,
        status,
      }
    })
  }, [logs])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Attendance Logs</h1>
        <p className="mt-2 text-sm text-blue-200">Detailed time records for audit and review.</p>
      </div>

      <div className="rounded-2xl bg-blue-950 text-white ring-1 ring-blue-900/60 p-6 shadow-xl transition hover:-translate-y-0.5 hover:shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Latest Logs</h2>
          <button className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-blue-950 transition hover:bg-blue-100">
            Export CSV
          </button>
        </div>
        <div className="mt-6 space-y-3 text-sm text-blue-200">
          {loading ? (
            <p className="text-blue-300">Loading...</p>
          ) : rows.length ? (
            rows.map((log) => (
            <div
              key={`${log.employeeName}-${log.checkIn}-${log.checkOut}`}
              className="flex items-center justify-between rounded-xl border border-blue-900 px-4 py-3"
            >
              <div>
                <p className="font-semibold text-white">{log.employeeName}</p>
                <p className="text-xs text-blue-300">Check-in: {log.checkIn || '—'}</p>
                <p className="text-xs text-blue-300">Check-out: {log.checkOut || '—'}</p>
              </div>
              <span className="text-xs uppercase tracking-[0.2em] text-blue-200">{log.status}</span>
            </div>
            ))
          ) : (
            <p className="text-blue-300">No attendance logs found.</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default AttendanceLogs
