import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { applyLeaveRecord, clearLeaveMutation, clearLeaveStatusMutation, updateLeaveStatusRecord } from '@/features/leave/leaveSlice'
import type { LeaveApplyPayload } from '@/features/leave/leaveType'
import SharedSidebar from '@/shared/SharedSidebar'
import type { LeaveApplyResponse } from '@/features/leave/leaveType'
import { fetchLeaves, fetchLeaveStatus, fetchMyLeaves } from '@/services/leaveService'

const initialFormData: LeaveApplyPayload = {
  leaveType: '',
  startDate: '',
  endDate: '',
  reason: '',
}

type LeaveRow = LeaveApplyResponse & {
  // allow common backend field naming variants
  leave_type?: string
  start_date?: string
  end_date?: string
}

const LeaveApply = () => {
  const dispatch = useAppDispatch()
  const role = useAppSelector((state) => state.auth.user?.role ?? null)
  const { mutationStatus, mutationError, statusMutationStatus } = useAppSelector((state) => state.leave)

  const canApply = role === 'ADMIN' || role === 'EMPLOYEE'

  const [formData, setFormData] = useState<LeaveApplyPayload>(initialFormData)
  const [history, setHistory] = useState<LeaveRow[]>([])
  const [listLoading, setListLoading] = useState(false)
  const [selectedLeaveId, setSelectedLeaveId] = useState<number | null>(null)
  const [selectedLeave, setSelectedLeave] = useState<LeaveRow | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const safeText = (value?: unknown) => {
    if (value === null || value === undefined) return '—'
    const s = typeof value === 'string' ? value.trim() : String(value)
    return s ? s : '—'
  }

  const normalizeRow = (row: LeaveRow) => {
    // Prefer backend snake_case when present.
    return {
      id: row.id,
      leaveType: (row.leaveType as string | undefined) ?? row.leave_type ?? '',
      startDate: (row.startDate as string | undefined) ?? row.start_date ?? '',
      endDate: (row.endDate as string | undefined) ?? row.end_date ?? '',
      reason: (row.reason as string | undefined) ?? '',
      status: (row.status as string | undefined) ?? (row.approval_status as string | undefined) ?? '—',
    }
  }

  const normalizedHistory = useMemo(() => history.map(normalizeRow), [history])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name as keyof LeaveApplyPayload]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!canApply) {
      toast.error('You are not allowed to apply for leave')
      return
    }

    try {
      dispatch(clearLeaveMutation())
      const result = await dispatch(applyLeaveRecord(formData)).unwrap()
      const applied = result as LeaveRow
      setHistory((prev) => [applied, ...prev])
      toast.success('Leave applied successfully')
      setFormData(initialFormData)
    } catch (err) {
      // unwrap() should throw the rejectWithValue string, but keep a fallback.
      console.error('applyLeaveRecord failed', err)
      const msg =
        typeof err === 'string'
          ? err
          : (err as { message?: string })?.message ?? (mutationError ?? 'Failed to apply leave')
      toast.error(msg)
    }
  }

  useEffect(() => {
    if (!role) return

    let isMounted = true
    setListLoading(true)
    const listPromise =
      role === 'EMPLOYEE'
        ? fetchMyLeaves({ status: 'APPROVED', limit: 50, offset: 0 })
        : fetchLeaves({ limit: 50, offset: 0 })

    listPromise
      .then((rows) => {
        if (!isMounted) return
        setHistory(rows as LeaveRow[])
      })
      .catch((err) => {
        console.error('fetchLeaves failed', err)
        toast.error('Failed to load leave requests')
      })
      .finally(() => {
        if (isMounted) setListLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [role])

  useEffect(() => {
    if (selectedLeaveId == null) return
    if (!normalizedHistory.some((r) => r.id === selectedLeaveId)) {
      setSelectedLeaveId(null)
      setSelectedLeave(null)
    }
  }, [normalizedHistory, selectedLeaveId])

  useEffect(() => {
    if (selectedLeaveId == null) {
      setSelectedLeave(null)
      return
    }
    const row = normalizedHistory.find((r) => r.id === selectedLeaveId)
    if (!row) return
    setSelectedLeave((prev) => (prev && prev.id === selectedLeaveId ? { ...row, ...prev } : row))
  }, [normalizedHistory, selectedLeaveId])

  const handleSelect = async (row: LeaveRow) => {
    if (row.id == null) return
    setSelectedLeaveId(row.id)
    setSelectedLeave(row)
    setDetailLoading(true)
    try {
      const detail = await fetchLeaveStatus(row.id)
      setSelectedLeave((prev) => normalizeRow({ ...(prev ?? row), ...(detail as LeaveRow) }))
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status
      console.error('fetchLeaveStatus failed', err)
      if (status !== 404 && status !== 405) {
        toast.error('Failed to load leave details')
      }
    } finally {
      setDetailLoading(false)
    }
  }

  const updateRowStatus = async (leaveId: number, nextStatus: 'approved' | 'rejected') => {
    try {
      dispatch(clearLeaveStatusMutation())
      const result = await dispatch(
        updateLeaveStatusRecord({
          leaveId,
          payload: { status: nextStatus },
        }),
      ).unwrap()

      const rawNext = (result as Record<string, unknown>)?.status ?? (result as Record<string, unknown>)?.approval_status
      const normalizedNext =
        typeof rawNext === 'string' && rawNext.trim()
          ? rawNext.trim().toLowerCase()
          : nextStatus

      setHistory((prev) =>
        prev.map((r) =>
          r.id === leaveId
            ? {
                ...r,
                status: normalizedNext,
                approval_status: normalizedNext,
              }
            : r,
        ),
      )
      setSelectedLeave((prev) =>
        prev && prev.id === leaveId
          ? {
              ...prev,
              status: normalizedNext,
              approval_status: normalizedNext,
            }
          : prev,
      )
      toast.success(`Leave ${normalizedNext}`)
    } catch (err) {
      console.error('updateRowStatus failed', err)
      const msg =
        typeof err === 'string'
          ? err
          : (err as { message?: string })?.message ?? 'Failed to update leave status'
      toast.error(msg)
    }
  }

  return (
    <div className="grid h-[calc(100vh-72px-32px)] gap-6 overflow-hidden lg:grid-cols-[300px_1fr]">
      <SharedSidebar
        title="Leave"
        subtitle="Apply and track your requests"
        showAction={false}
        childrenCreate={
          <div className="space-y-3">
            {!canApply && <p className="text-xs text-red-300">You are not allowed to apply for leave.</p>}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <p className="mb-1 text-xs text-[#9CB0CF]">Leave Type</p>
                <select
                  name="leaveType"
                  value={formData.leaveType}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-[#2A3A5A] bg-[#1A2A45] px-3 py-2 text-xs text-white disabled:opacity-60"
                  required
                  disabled={mutationStatus === 'loading' || !canApply}
                >
                  <option value="">Select Leave Type</option>
                  <option value="Sick">Sick Leave</option>
                  <option value="Casual">Casual Leave</option>
                  <option value="Paid">Paid Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="mb-1 text-xs text-[#9CB0CF]">Start</p>
                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#2A3A5A] bg-[#1A2A45] px-2 py-2 text-xs text-white disabled:opacity-60"
                    required
                    disabled={mutationStatus === 'loading' || !canApply}
                  />
                </div>
                <div>
                  <p className="mb-1 text-xs text-[#9CB0CF]">End</p>
                  <input
                    type="date"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#2A3A5A] bg-[#1A2A45] px-2 py-2 text-xs text-white disabled:opacity-60"
                    required
                    disabled={mutationStatus === 'loading' || !canApply}
                  />
                </div>
              </div>

              <div>
                <p className="mb-1 text-xs text-[#9CB0CF]">Reason</p>
                <textarea
                  name="reason"
                  value={formData.reason}
                  onChange={handleChange}
                  placeholder="Enter reason"
                  className="w-full resize-none rounded-xl border border-[#2A3A5A] bg-[#1A2A45] px-3 py-2 text-xs text-white placeholder:text-[#9CB0CF] disabled:opacity-60"
                  required
                  disabled={mutationStatus === 'loading' || !canApply}
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#3B82F6] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#2563EB] disabled:opacity-60"
                disabled={mutationStatus === 'loading' || !canApply}
              >
                {mutationStatus === 'loading' ? 'Applying...' : 'Apply Leave'}
              </button>

              {mutationError && <p className="text-xs text-red-300">{mutationError}</p>}
            </form>
          </div>
        }
        childrenList={
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-[#F5F8FF]">Leave History</p>
              <p className="text-[11px] text-[#9CB0CF]">{history.length} requests</p>
            </div>

            {listLoading ? (
              <p className="text-xs text-[#9CB0CF]">Loading leave requests...</p>
            ) : normalizedHistory.length === 0 ? (
              <p className="text-xs text-[#9CB0CF]">No leave requests yet.</p>
            ) : (
              <div className="space-y-2">
                {normalizedHistory.map((row) => {
                  const isSelected = selectedLeaveId != null && row.id === selectedLeaveId
                  const canSelect = row.id != null
                  return (
                    <button
                      key={row.id ?? `${row.startDate}-${row.endDate}-${row.leaveType}`}
                      type="button"
                      onClick={() => handleSelect(row)}
                      disabled={!canSelect}
                      className={`w-full rounded-2xl border border-[#2A3A5A] px-3 py-2 text-left text-[11px] transition hover:bg-[#223558] ${
                        isSelected ? 'bg-[#223558] text-white' : 'bg-[#1A2A45] text-[#F5F8FF]'
                      } disabled:opacity-60`}
                    >
                      <p className="font-semibold">{safeText(row.leaveType)}</p>
                      <p className="text-[11px] text-[#9CB0CF]">
                        {safeText(row.startDate).slice(0, 10)} - {safeText(row.endDate).slice(0, 10)}
                      </p>
                      <p
                        className={`mt-1 text-[11px] font-semibold ${
                          typeof row.status === 'string' && row.status.toLowerCase() === 'approved'
                            ? 'text-green-200'
                            : typeof row.status === 'string' && row.status.toLowerCase() === 'rejected'
                              ? 'text-red-200'
                              : 'text-[#9CB0CF]'
                        }`}
                      >
                        Status: {safeText(row.status)}
                      </p>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        }
      />

      <section className="h-full overflow-hidden rounded-2xl bg-[#0F1C2E] text-[#F5F8FF] ring-1 ring-[#2A3A5A] p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Leave</h1>
            <p className="text-sm text-[#9CB0CF]">Submit your request from the sidebar.</p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-[#2A3A5A] bg-[#1A2A45] p-4">
          {selectedLeave ? (
            (() => {
              const statusLower = typeof selectedLeave.status === 'string' ? selectedLeave.status.toLowerCase() : ''
              const isFinal = statusLower === 'approved' || statusLower === 'rejected'
              const canReview = role === 'ADMIN' && !isFinal && selectedLeave.id != null

              return (
                <div className="grid gap-4 md:grid-cols-2">
                  {detailLoading && (
                    <p className="md:col-span-2 text-xs text-[#9CB0CF]">Loading details...</p>
                  )}
                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3">
                    <p className="text-xs text-[#9CB0CF]">Leave Type</p>
                    <p className="font-semibold text-[#F5F8FF]">{safeText(selectedLeave.leaveType)}</p>
                  </div>
                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3">
                    <p className="text-xs text-[#9CB0CF]">Record ID</p>
                    <p className="font-semibold text-[#F5F8FF]">{safeText(selectedLeave.id)}</p>
                  </div>
                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3">
                    <p className="text-xs text-[#9CB0CF]">Start</p>
                    <p className="font-semibold text-[#F5F8FF]">{safeText(selectedLeave.startDate).slice(0, 10)}</p>
                  </div>
                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3">
                    <p className="text-xs text-[#9CB0CF]">End</p>
                    <p className="font-semibold text-[#F5F8FF]">{safeText(selectedLeave.endDate).slice(0, 10)}</p>
                  </div>

                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3 md:col-span-2">
                    <p className="text-xs text-[#9CB0CF]">Reason</p>
                    <p className="mt-1 font-semibold text-[#F5F8FF]">{safeText(selectedLeave.reason)}</p>
                  </div>

                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3 md:col-span-1">
                    <p className="text-xs text-[#9CB0CF]">Status</p>
                    <p className="mt-1 font-semibold text-[#F5F8FF]">
                      {safeText(selectedLeave.status)}
                    </p>
                  </div>

                  <div className="flex items-end justify-end md:col-span-1">
                    {role === 'ADMIN' ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => selectedLeave.id != null && updateRowStatus(selectedLeave.id, 'approved')}
                          disabled={statusMutationStatus === 'loading' || !canReview}
                          className="rounded-xl bg-[#22C55E] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#16A34A] disabled:opacity-60"
                        >
                          Approved
                        </button>
                        <button
                          type="button"
                          onClick={() => selectedLeave.id != null && updateRowStatus(selectedLeave.id, 'rejected')}
                          disabled={statusMutationStatus === 'loading' || !canReview}
                          className="rounded-xl bg-[#EF4444] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#DC2626] disabled:opacity-60"
                        >
                          Rejected
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-[#9CB0CF]">Your admin will update status.</p>
                    )}
                  </div>
                </div>
              )
            })()
          ) : (
            <>
              <p className="text-sm font-semibold">Leave Details</p>
              <p className="mt-2 text-sm text-[#9CB0CF]">
                Click a leave request from the left “Leave History” list to view details.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

export default LeaveApply
