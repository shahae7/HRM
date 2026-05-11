import { useEffect, useMemo, useState } from 'react'
import authApi from '@/api/authApi'
import { fetchEmployeeById, fetchEmployees } from '@/services/employeeService'
import type { EmployeeDetail, EmployeeListItem } from '@/features/employees/employeesTypes'

type AttendanceHistoryItem = {
  id?: number
  employee_id?: number
  employee_name?: string
  employee_email?: string
  date?: string
  leave_type?: string
  leave_description?: string
  check_in?: string
  check_out?: string
  worked_hours?: number
  worked_minutes?: number
  worked_time?: string
  min_required_hours?: number
  work_percentage?: number
  logs?: Array<{
    id?: number
    attendance_id?: number
    check_in?: string
    check_out?: string
    worked_hours?: number
  }>
  [key: string]: unknown
}

const asText = (value: unknown, fallback = '-') => {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return fallback
}

const formatDateTime = (value: unknown) => {
  if (!value || typeof value !== 'string') return '-'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleString()
}

const Attendance = () => {
  const [employees, setEmployees] = useState<EmployeeListItem[]>([])
  const [employeesLoading, setEmployeesLoading] = useState(false)
  const [employeesError, setEmployeesError] = useState<string | null>(null)

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null)
  const [employeeDetail, setEmployeeDetail] = useState<EmployeeDetail | null>(null)
  const [employeeDetailLoading, setEmployeeDetailLoading] = useState(false)
  const [employeeDetailError, setEmployeeDetailError] = useState<string | null>(null)

  const [history, setHistory] = useState<AttendanceHistoryItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)

  useEffect(() => {
    const loadEmployees = async () => {
      setEmployeesLoading(true)
      setEmployeesError(null)
      try {
        const response = await fetchEmployees()
        setEmployees(response.data ?? [])
      } catch {
        setEmployeesError('Unable to load employees.')
      } finally {
        setEmployeesLoading(false)
      }
    }

    loadEmployees()
  }, [])

  useEffect(() => {
    if (!selectedEmployeeId) return

    const loadEmployeeData = async () => {
      setEmployeeDetailLoading(true)
      setEmployeeDetailError(null)
      setHistoryLoading(true)
      setHistoryError(null)

      try {
        const detail = await fetchEmployeeById(selectedEmployeeId)
        setEmployeeDetail(detail)
      } catch {
        setEmployeeDetail(null)
        setEmployeeDetailError('Unable to load employee details.')
      } finally {
        setEmployeeDetailLoading(false)
      }

      try {
        const response = await authApi.get<unknown>(
          `/attendance/history?employee_id=${selectedEmployeeId}&limit=10&offset=0`,
        )
        const raw = response.data as
          | AttendanceHistoryItem[]
          | { data?: AttendanceHistoryItem[]; results?: AttendanceHistoryItem[] }
        setHistory(Array.isArray(raw) ? raw : (raw.data ?? raw.results ?? []))
      } catch {
        setHistory([])
        setHistoryError('Unable to load attendance history.')
      } finally {
        setHistoryLoading(false)
      }
    }

    loadEmployeeData()
  }, [selectedEmployeeId])

  const selectedEmployeeName = useMemo(() => {
    if (employeeDetail?.full_name) return employeeDetail.full_name
    const selected = employees.find((emp) => emp.id === selectedEmployeeId)
    return selected?.name ?? '-'
  }, [employeeDetail?.full_name, employees, selectedEmployeeId])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Attendance</h1>
        <p className="mt-2 text-sm text-blue-200">Admin attendance history by employee.</p>
      </div>

      <div className={`grid gap-4 ${selectedEmployeeId ? 'lg:grid-cols-[320px_1fr]' : 'lg:grid-cols-[320px]'}`}>
        <div className="rounded-2xl bg-blue-950 text-white ring-1 ring-blue-900/60 p-4 shadow-xl">
          <h2 className="text-lg font-semibold">Employees</h2>
          <p className="mt-1 text-xs text-blue-300">Select an employee to view details and attendance.</p>

          {employeesLoading ? <p className="mt-4 text-sm text-blue-200">Loading employees...</p> : null}
          {employeesError ? <p className="mt-4 text-sm text-red-300">{employeesError}</p> : null}

          <div className="mt-4 max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {employees.map((employee) => (
              <button
                key={employee.id}
                type="button"
                onClick={() => setSelectedEmployeeId(employee.id)}
                className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                  selectedEmployeeId === employee.id
                    ? 'border-blue-300 bg-blue-800/70'
                    : 'border-blue-900 bg-blue-900/40 hover:bg-blue-900/70'
                }`}
              >
                <p className="font-semibold">{employee.name}</p>
                <p className="text-xs text-blue-200">{employee.email}</p>
              </button>
            ))}
          </div>
        </div>

        {selectedEmployeeId ? <div className="space-y-4">
          <div className="rounded-2xl bg-blue-950 text-white ring-1 ring-blue-900/60 p-6 shadow-xl">
            <h2 className="text-lg font-semibold">Employee Details</h2>
            {employeeDetailLoading ? <p className="mt-3 text-sm text-blue-200">Loading employee detail...</p> : null}
            {employeeDetailError ? <p className="mt-3 text-sm text-red-300">{employeeDetailError}</p> : null}

            {!employeeDetailLoading && !employeeDetailError ? (
              <div className="mt-4 grid gap-3 text-sm text-blue-200 md:grid-cols-2">
                <div className="rounded-xl border border-blue-900 px-4 py-3">
                  <p className="text-xs text-blue-300">Name</p>
                  <p className="font-semibold text-white">{selectedEmployeeName}</p>
                </div>
                <div className="rounded-xl border border-blue-900 px-4 py-3">
                  <p className="text-xs text-blue-300">Employee ID</p>
                  <p className="font-semibold text-white">{asText(employeeDetail?.employee_id ?? selectedEmployeeId)}</p>
                </div>
                <div className="rounded-xl border border-blue-900 px-4 py-3">
                  <p className="text-xs text-blue-300">Email</p>
                  <p className="font-semibold text-white">{asText(employeeDetail?.email)}</p>
                </div>
                <div className="rounded-xl border border-blue-900 px-4 py-3">
                  <p className="text-xs text-blue-300">Department</p>
                  <p className="font-semibold text-white">{asText(employeeDetail?.employment_details?.department)}</p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl bg-blue-950 text-white ring-1 ring-blue-900/60 p-6 shadow-xl">
          <h2 className="text-lg font-semibold">Attendance History</h2>

            {historyLoading ? <p className="mt-3 text-sm text-blue-200">Loading attendance history...</p> : null}
            {historyError ? <p className="mt-3 text-sm text-red-300">{historyError}</p> : null}

            {!historyLoading && !historyError && history.length === 0 && selectedEmployeeId ? (
              <p className="mt-3 text-sm text-blue-200">No attendance records found.</p>
            ) : null}

            {!historyLoading && !historyError && history.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-blue-900 text-blue-300">
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Check In</th>
                      <th className="px-3 py-2 font-medium">Check Out</th>
                      <th className="px-3 py-2 font-medium">Leave Type</th>
                      <th className="px-3 py-2 font-medium">Worked Time</th>
                      <th className="px-3 py-2 font-medium">Logs Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((row, index) => (
                      <tr key={String(row.id ?? index)} className="border-b border-blue-900/60">
                        <td className="px-3 py-2">{formatDateTime(row.date)}</td>
                        <td className="px-3 py-2">{formatDateTime(row.check_in)}</td>
                        <td className="px-3 py-2">{formatDateTime(row.check_out)}</td>
                        <td className="px-3 py-2">{asText(row.leave_type, '-')}</td>
                        <td className="px-3 py-2">{asText(row.worked_time, '-')}</td>
                        <td className="px-3 py-2">{Array.isArray(row.logs) ? row.logs.length : 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </div> : null}
      </div>
    </div>
  )
}

export default Attendance






