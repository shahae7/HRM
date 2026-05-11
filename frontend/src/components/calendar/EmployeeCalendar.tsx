import { useEffect, useMemo, useState } from 'react'
import { fetchCalendar, type CalendarDay } from '@/services/calendarService'

type Props = {
  employeeId?: number | null
  title?: string
}

const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const getDaysInMonth = (year: number, monthIndex: number) => {
  return new Date(year, monthIndex + 1, 0).getDate()
}

const getMonthStartDay = (year: number, monthIndex: number) => {
  return new Date(year, monthIndex, 1).getDay()
}

const EmployeeCalendar = ({ employeeId, title = 'Calendar' }: Props) => {
  const today = new Date()
  const [month, setMonth] = useState(today.getMonth() + 1)
  const [year, setYear] = useState(today.getFullYear())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [days, setDays] = useState<CalendarDay[]>([])
  const [selectedDay, setSelectedDay] = useState<CalendarDay | null>(null)

  useEffect(() => {
    const load = async () => {
      if (!year || !month) return
      setLoading(true)
      setError(null)
      try {
        const params = employeeId ? { month, year, employee_id: employeeId } : { month, year }
        const data = await fetchCalendar(params)
        setDays(data.data ?? [])
      } catch (err) {
        console.error('fetchCalendar failed', err)
        setError('Failed to load calendar')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [month, year, employeeId])

  useEffect(() => {
    setSelectedDay(null)
  }, [month, year, employeeId])

  const dayMap = useMemo(() => {
    const map = new Map<string, CalendarDay>()
    days.forEach((item) => map.set(item.date, item))
    return map
  }, [days])

  const normalizeStatus = (status: string | undefined | null) => (status ?? '').trim().toUpperCase()

  const isPresentStatus = (status: string | undefined | null) => {
    return normalizeStatus(status) === 'PRESENT'
  }

  const getFirstValue = (day: CalendarDay, keys: string[]) => {
    const rec = day as unknown as Record<string, unknown>
    for (const k of keys) {
      const v = rec[k]
      if (typeof v === 'string' || typeof v === 'number') return String(v)
      if (v && typeof v === 'object') {
        const nested = v as Record<string, unknown>
        const nestedVal = nested.time ?? nested.value ?? nested.at
        if (typeof nestedVal === 'string' || typeof nestedVal === 'number') return String(nestedVal)
      }
    }
    return ''
  }

  const selectedCheckIn = selectedDay
    ? getFirstValue(selectedDay, ['check_in_time', 'check_in_at', 'check_in', 'checkin_time', 'check_in_time_str'])
    : ''

  const selectedCheckOut = selectedDay
    ? getFirstValue(selectedDay, ['check_out_time', 'check_out_at', 'check_out', 'checkout_time', 'check_out_time_str'])
    : ''

  const monthIndex = month - 1
  const daysInMonth = getDaysInMonth(year, monthIndex)
  const startDay = getMonthStartDay(year, monthIndex)
  const weeks: Array<Array<{ dateKey?: string; dayNumber?: number }>> = []

  let currentDay = 1 - startDay
  while (currentDay <= daysInMonth) {
    const week: Array<{ dateKey?: string; dayNumber?: number }> = []
    for (let i = 0; i < 7; i += 1) {
      if (currentDay > 0 && currentDay <= daysInMonth) {
        const day = String(currentDay).padStart(2, '0')
        const monthStr = String(month).padStart(2, '0')
        week.push({
          dayNumber: currentDay,
          dateKey: `${year}-${monthStr}-${day}`,
        })
      } else {
        week.push({})
      }
      currentDay += 1
    }
    weeks.push(week)
  }

  const yearOptions = Array.from({ length: 7 }).map((_, idx) => today.getFullYear() - 3 + idx)

  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="flex items-center gap-2">
          <select
            className="rounded-lg border border-blue-100 bg-white px-3 py-1.5 text-sm text-blue-900"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {monthNames.map((label, idx) => (
              <option key={label} value={idx + 1}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-blue-100 bg-white px-3 py-1.5 text-sm text-blue-900"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {yearOptions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <p className="mt-4 text-sm text-blue-600">Loading calendar...</p>}
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="mt-4 overflow-hidden rounded-xl border border-blue-100">
          <div className="grid grid-cols-7 bg-blue-50 text-xs font-semibold text-blue-700">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="px-2 py-2 text-center">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {weeks.flat().map((cell, idx) => {
              const data = cell.dateKey ? dayMap.get(cell.dateKey) : undefined
              const status = data?.status || ''
              const statusLabel = status || ''
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!cell.dayNumber || !cell.dateKey}
                  onClick={() => {
                    if (data) setSelectedDay(data)
                  }}
                  aria-label={cell.dateKey ? `Day ${cell.dayNumber}` : 'Empty day'}
                  className="min-h-[72px] border-t border-blue-100 px-2 py-2 text-left text-xs text-blue-700 disabled:cursor-default disabled:bg-white"
                >
                  {cell.dayNumber ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-semibold text-blue-900">{cell.dayNumber}</div>
                        {selectedDay?.date === cell.dateKey && (
                          <div className="text-[10px] font-semibold text-blue-700">Selected</div>
                        )}
                      </div>
                      {statusLabel ? (
                        <div
                          className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            statusLabel === 'HOLIDAY'
                              ? 'bg-green-100 text-green-700'
                              : statusLabel === 'LEAVE'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {statusLabel}
                        </div>
                      ) : (
                        <div className="mt-1 text-[10px] text-blue-400">—</div>
                      )}
                    </>
                  ) : (
                    <div className="text-blue-200"> </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {selectedDay && isPresentStatus(selectedDay.status) && (
        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <h3 className="text-sm font-semibold text-blue-950">Present Day Details</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 text-sm text-blue-800">
            <div className="rounded-lg bg-white p-3 ring-1 ring-blue-100">
              <p className="text-xs text-blue-500">Check-in</p>
              <p className="mt-1 font-semibold text-blue-950">{selectedCheckIn || '—'}</p>
            </div>
            <div className="rounded-lg bg-white p-3 ring-1 ring-blue-100">
              <p className="text-xs text-blue-500">Check-out</p>
              <p className="mt-1 font-semibold text-blue-950">{selectedCheckOut || '—'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EmployeeCalendar
