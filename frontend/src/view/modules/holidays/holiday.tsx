import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import SharedSidebar from '@/shared/SharedSidebar'
import { clearHolidaySelection, createHolidayRecord, loadHolidays, selectHoliday } from '@/features/holiday/holidaySlice'

const Holiday = () => {
  const dispatch = useAppDispatch()
  const { list, listStatus, listError, selectedId, mutationStatus, mutationError } = useAppSelector(
    (state) => state.holiday
  )
  const role = useAppSelector((state) => state.auth.user?.role ?? null)
  const canCreateHoliday = role === 'ADMIN'

  const now = useMemo(() => new Date(), [])
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1)
  const [filterYear, setFilterYear] = useState(now.getFullYear())
  const [showCreate, setShowCreate] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))

  const total = useMemo(() => list.length, [list.length])
  const selected = list.find((h) => h.id === selectedId) ?? null

  useEffect(() => {
    dispatch(
      loadHolidays({
        month: filterMonth,
        year: filterYear,
        limit: 50,
        offset: 0,
      })
    )
  }, [dispatch, filterMonth, filterYear])

  useEffect(() => {
    if (selectedId != null && !list.some((h) => h.id === selectedId)) {
      dispatch(clearHolidaySelection())
    }
  }, [dispatch, list, selectedId])

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!canCreateHoliday) {
      toast.error('You are not allowed to create holidays')
      return
    }
    try {
      await dispatch(createHolidayRecord({ title: title.trim(), date })).unwrap()
      setTitle('')
      setDate(new Date().toISOString().slice(0, 10))
      setShowCreate(false)
      dispatch(
        loadHolidays({
          month: filterMonth,
          year: filterYear,
          limit: 50,
          offset: 0,
        })
      )
      toast.success('Holiday created')
    } catch {
      toast.error('Failed to create holiday')
    }
  }

  const safeText = (value?: string | number | null) => {
    if (value === null || value === undefined) return '—'
    if (typeof value === 'string' && value.trim() === '') return '—'
    return String(value)
  }

  const monthLabel = (m: number) =>
    new Date(2000, m - 1, 1).toLocaleString('en', { month: 'short' })

  const yearOptions = useMemo(() => {
    const y = now.getFullYear()
    return Array.from({ length: 11 }, (_, i) => y - 5 + i)
  }, [now])

  return (
    <div className="grid h-[calc(100vh-72px-32px)] gap-6 overflow-hidden lg:grid-cols-[300px_1fr]">
      <SharedSidebar
        title="Holidays"
        subtitle={`${total} in ${monthLabel(filterMonth)} ${filterYear}`}
        showAction={canCreateHoliday}
        actionLabel={showCreate ? 'Close' : 'Add Holiday'}
        onAction={canCreateHoliday ? () => setShowCreate((prev) => !prev) : undefined}
        childrenCreate={
          canCreateHoliday ? (
            <>
              <div className="mt-0 flex flex-wrap gap-2">
                <select
                  className="min-w-0 flex-1 rounded-lg border border-blue-900 bg-blue-950/60 px-2 py-2 text-xs text-white"
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(Number(e.target.value))}
                  aria-label="Month"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </select>
                <select
                  className="min-w-0 flex-1 rounded-lg border border-blue-900 bg-blue-950/60 px-2 py-2 text-xs text-white"
                  value={filterYear}
                  onChange={(e) => setFilterYear(Number(e.target.value))}
                  aria-label="Year"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              {showCreate && (
                <form className="mt-4 space-y-2" onSubmit={handleCreate}>
                  <input
                    className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                    placeholder="Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                  <input
                    type="date"
                    className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                  <button
                    className="w-full rounded-lg bg-white px-3 py-2 text-xs font-semibold text-blue-950 transition hover:bg-blue-100"
                    type="submit"
                    disabled={mutationStatus === 'loading'}
                  >
                    {mutationStatus === 'loading' ? 'Saving...' : 'Create'}
                  </button>
                  {mutationError && <p className="text-xs text-red-300">{mutationError}</p>}
                </form>
              )}
            </>
          ) : undefined

        }
        childrenList={
          <>
            {listStatus === 'loading' && <p className="text-xs text-blue-300">Loading holidays...</p>}
            {listError && <p className="text-xs text-red-300">{listError}</p>}
            {listStatus === 'succeeded' && list.length === 0 && (
              <p className="text-xs text-blue-300">No holidays for this month.</p>
            )}
            {listStatus === 'succeeded' &&
              list.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => dispatch(selectHoliday(row.id))}
                  className={`w-full rounded-xl border border-blue-900 px-3 py-2 text-left transition hover:bg-blue-900/50 ${
                    selectedId === row.id ? 'bg-blue-900/70 text-white' : ''
                  }`}
                >
                  <p className="font-semibold text-white">{row.title}</p>
                  <p className="text-xs text-blue-300">{row.date}</p>
                </button>
              ))}
          </>
        }
      />

      <section className="h-full overflow-y-auto rounded-2xl bg-white text-blue-950 ring-1 ring-blue-100 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Holiday detail</h1>
            <p className="text-sm text-blue-600">Select a holiday from the list.</p>
          </div>
        </div>

        {selected ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-blue-100 px-4 py-3">
              <p className="text-xs text-blue-500">Title</p>
              <p className="font-semibold text-blue-950">{safeText(selected.title)}</p>
            </div>
            <div className="rounded-xl border border-blue-100 px-4 py-3">
              <p className="text-xs text-blue-500">Date</p>
              <p className="font-semibold text-blue-950">{safeText(selected.date)}</p>
            </div>
            <div className="rounded-xl border border-blue-100 px-4 py-3">
              <p className="text-xs text-blue-500">Record ID</p>
              <p className="font-semibold text-blue-950">{safeText(selected.id)}</p>
            </div>
            {selected.created_by != null && (
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Created by (user id)</p>
                <p className="font-semibold text-blue-950">{safeText(selected.created_by)}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-6 text-sm text-blue-600">Create a holiday or pick one from the sidebar.</p>
        )}
      </section>
    </div>
  )
}

export default Holiday
