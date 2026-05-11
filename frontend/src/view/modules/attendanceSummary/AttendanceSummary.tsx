import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import SharedSidebar from '@/shared/SharedSidebar'
import {
  clearAttendanceSummarySelection,
  createAttendanceSummaryRecord,
  deleteAttendanceSummaryRecord,
  loadAttendanceSummaries,
  selectAttendanceSummary,
  updateAttendanceSummaryRecord,
} from '@/features/attendencesummary/attendencesummarySlice'

const AttendanceSummary = () => {
  const dispatch = useAppDispatch()
  const { list, listStatus, listError, selectedId, mutationStatus, mutationError } = useAppSelector(
    (state) => state.attendanceSummary
  )
  const role = useAppSelector((state) => state.auth.user?.role ?? null)

  const now = useMemo(() => new Date(), [])
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1)
  const [filterYear, setFilterYear] = useState(now.getFullYear())
  const [showCreate, setShowCreate] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [formState, setFormState] = useState({
    date: now.toISOString().slice(0, 10),
    present_count: '0',
    absent_count: '0',
    wfh_count: '0',
  })
  const [editState, setEditState] = useState({
    date: '',
    present_count: '0',
    absent_count: '0',
    wfh_count: '0',
  })

  useEffect(() => {
    dispatch(
      loadAttendanceSummaries({
        month: filterMonth,
        year: filterYear,
        limit: 50,
        offset: 0,
      })
    )
  }, [dispatch, filterMonth, filterYear])

  useEffect(() => {
    if (selectedId != null && !list.some((row) => row.id === selectedId)) {
      dispatch(clearAttendanceSummarySelection())
    }
  }, [dispatch, list, selectedId])

  const selected = list.find((row) => row.id === selectedId) ?? null

  useEffect(() => {
    if (!selected) {
      setEditState({ date: '', present_count: '0', absent_count: '0', wfh_count: '0' })
      setShowEdit(false)
      return
    }
    setEditState({
      date: selected.date,
      present_count: String(selected.present_count),
      absent_count: String(selected.absent_count),
      wfh_count: String(selected.wfh_count),
    })
    setShowEdit(false)
  }, [selected])

  const handleSelect = (id: number) => {
    dispatch(selectAttendanceSummary(id))
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await dispatch(
        createAttendanceSummaryRecord({
          date: formState.date,
          present_count: Number(formState.present_count) || 0,
          absent_count: Number(formState.absent_count) || 0,
          wfh_count: Number(formState.wfh_count) || 0,
        })
      ).unwrap()
      setFormState({
        date: new Date().toISOString().slice(0, 10),
        present_count: '0',
        absent_count: '0',
        wfh_count: '0',
      })
      setShowCreate(false)
      dispatch(
        loadAttendanceSummaries({
          month: filterMonth,
          year: filterYear,
          limit: 50,
          offset: 0,
        })
      )
      toast.success('Attendance summary saved')
    } catch {
      toast.error('Failed to save attendance summary')
    }
  }

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedId) return
    try {
      await dispatch(
        updateAttendanceSummaryRecord({
          id: selectedId,
          payload: {
            date: editState.date,
            present_count: Number(editState.present_count) || 0,
            absent_count: Number(editState.absent_count) || 0,
            wfh_count: Number(editState.wfh_count) || 0,
          },
        })
      ).unwrap()
      setShowEdit(false)
      toast.success('Attendance summary updated')
    } catch {
      toast.error('Failed to update attendance summary')
    }
  }

  const handleDelete = async () => {
    if (!selectedId) return
    const ok = window.confirm('Delete this attendance summary for this date?')
    if (!ok) return
    try {
      await dispatch(deleteAttendanceSummaryRecord(selectedId)).unwrap()
      toast.success('Attendance summary deleted')
    } catch {
      toast.error('Failed to delete attendance summary')
    }
  }

  const safeText = (value?: string | number | null) => {
    if (value === null || value === undefined) return '—'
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
        title="Attendance Summary"
        subtitle={`${list.length} day(s) · ${monthLabel(filterMonth)} ${filterYear}`}
        actionLabel={showCreate ? 'Close' : 'Add Summary'}
        onAction={() => setShowCreate((prev) => !prev)}
        childrenCreate={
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
                  type="date"
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white"
                  value={formState.date}
                  onChange={(e) => setFormState((prev) => ({ ...prev, date: e.target.value }))}
                  required
                />
                <input
                  type="number"
                  min={0}
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                  placeholder="Present"
                  value={formState.present_count}
                  onChange={(e) => setFormState((prev) => ({ ...prev, present_count: e.target.value }))}
                  required
                />
                <input
                  type="number"
                  min={0}
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                  placeholder="Absent"
                  value={formState.absent_count}
                  onChange={(e) => setFormState((prev) => ({ ...prev, absent_count: e.target.value }))}
                  required
                />
                <input
                  type="number"
                  min={0}
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                  placeholder="Work from home"
                  value={formState.wfh_count}
                  onChange={(e) => setFormState((prev) => ({ ...prev, wfh_count: e.target.value }))}
                  required
                />
                <button
                  className="w-full rounded-lg bg-white px-3 py-2 text-xs font-semibold text-blue-950 transition hover:bg-blue-100"
                  type="submit"
                  disabled={mutationStatus === 'loading'}
                >
                  {mutationStatus === 'loading' ? 'Saving...' : 'Save'}
                </button>
                {mutationError && <p className="text-xs text-red-300">{mutationError}</p>}
              </form>
            )}
          </>
        }
        childrenList={
          <>
            {listStatus === 'loading' && <p>Loading summaries...</p>}
            {listError && <p className="text-red-300">{listError}</p>}
            {listStatus === 'succeeded' &&
              list.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => handleSelect(row.id)}
                  className={`w-full rounded-xl border border-blue-900 px-3 py-2 text-left transition hover:bg-blue-900/50 ${
                    selectedId === row.id ? 'bg-blue-900/70 text-white' : ''
                  }`}
                >
                  <p className="font-semibold text-white">{row.date}</p>
                  <p className="text-xs text-blue-300">
                    {row.present_count} Present · {row.absent_count} Absent · {row.wfh_count} Work from home
                  </p>
                </button>
              ))}
            {listStatus === 'succeeded' && list.length === 0 && (
              <p className="text-xs text-blue-300">No records for this month.</p>
            )}
          </>
        }
      />

      <section className="h-full overflow-y-auto rounded-2xl bg-white text-blue-950 ring-1 ring-blue-100 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Summary detail</h1>
            <p className="text-sm text-blue-600">Select a day from the list to view counts.</p>
          </div>
          {selected && role === 'ADMIN' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-full border border-red-200 px-3 py-1 text-xs text-red-600 transition hover:bg-red-50"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setShowEdit((prev) => !prev)}
                className="rounded-full border border-blue-200 px-3 py-1 text-xs text-blue-700 transition hover:bg-blue-50"
              >
                {showEdit ? 'Close edit' : 'Edit'}
              </button>
            </div>
          )}
        </div>

        {selected ? (
          <>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Date</p>
                {showEdit ? (
                  <input
                    type="date"
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    value={editState.date}
                    onChange={(e) => setEditState((prev) => ({ ...prev, date: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(selected.date)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Record ID</p>
                <p className="font-semibold text-blue-950">{safeText(selected.id)}</p>
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Present</p>
                {showEdit ? (
                  <input
                    type="number"
                    min={0}
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    value={editState.present_count}
                    onChange={(e) => setEditState((prev) => ({ ...prev, present_count: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(selected.present_count)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Absent</p>
                {showEdit ? (
                  <input
                    type="number"
                    min={0}
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    value={editState.absent_count}
                    onChange={(e) => setEditState((prev) => ({ ...prev, absent_count: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(selected.absent_count)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Work from home</p>
                {showEdit ? (
                  <input
                    type="number"
                    min={0}
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    value={editState.wfh_count}
                    onChange={(e) => setEditState((prev) => ({ ...prev, wfh_count: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(selected.wfh_count)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Created by (user id)</p>
                <p className="font-semibold text-blue-950">{safeText(selected.created_by)}</p>
              </div>
            </div>

            {showEdit && role === 'ADMIN' && (
              <form className="mt-6 flex flex-wrap items-center gap-3" onSubmit={handleUpdate}>
                <button
                  className="rounded-full bg-blue-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-900"
                  type="submit"
                  disabled={mutationStatus === 'loading'}
                >
                  {mutationStatus === 'loading' ? 'Saving...' : 'Save changes'}
                </button>
                {mutationError && <p className="text-xs text-red-600">{mutationError}</p>}
              </form>
            )}
          </>
        ) : (
          <p className="mt-6 text-sm text-blue-600">Choose a summary from the sidebar.</p>
        )}
      </section>
    </div>
  )
}

export default AttendanceSummary
