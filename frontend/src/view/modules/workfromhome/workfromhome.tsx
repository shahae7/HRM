import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import SharedSidebar from '@/shared/SharedSidebar'
import {
  applyWorkFromHomeRecord,
  clearWorkFromHomeMutation,
  clearWorkFromHomeList,
  clearWorkFromHomeStatusMutation,
  fetchMyWorkFromHomeRecords,
  fetchWorkFromHomeRecords,
  updateWorkFromHomeStatusRecord,
} from '@/features/workfromhome/workfromhomeSlice'
import type { WorkFromHomeApplyPayload, WorkFromHomeApplyResponse } from '@/features/workfromhome/workfromhomeType'

const initialFormData: WorkFromHomeApplyPayload = {
  startDate: '',
  endDate: '',
  reason: '',
}

type WorkFromHomeRow = WorkFromHomeApplyResponse & {
  start_date?: string
  end_date?: string
}

const WorkFromHome = () => {
  const dispatch = useAppDispatch()
  const role = useAppSelector((state) => state.auth.user?.role ?? null)
  const { mutationStatus, mutationError, listStatus, listError, records, statusMutationStatus } = useAppSelector(
    (state) => state.workfromhome,
  )

  const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : null
  const isAdmin = normalizedRole === 'ADMIN'
  const canApply = normalizedRole === 'EMPLOYEE'

  const [formData, setFormData] = useState<WorkFromHomeApplyPayload>(initialFormData)
  const [history, setHistory] = useState<WorkFromHomeRow[]>([])
  const [listLoading, setListLoading] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [selectedRow, setSelectedRow] = useState<WorkFromHomeRow | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const safeText = (value?: unknown) => {
    if (value === null || value === undefined) return '-'
    const s = typeof value === 'string' ? value.trim() : String(value)
    return s ? s : '-'
  }

  const normalizeRow = (row: WorkFromHomeRow) => {
    return {
      id: row.id,
      startDate: (row.startDate as string | undefined) ?? row.start_date ?? '',
      endDate: (row.endDate as string | undefined) ?? row.end_date ?? '',
      reason: (row.reason as string | undefined) ?? '',
      status: (row.status as string | undefined) ?? (row.approval_status as string | undefined) ?? '-',
    }
  }

  const normalizedHistory = useMemo(() => history.map(normalizeRow), [history])
  const normalizedRecords = useMemo(() => (records || []).map(normalizeRow), [records])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name as keyof WorkFromHomeApplyPayload]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!canApply) {
      toast.error('You are not allowed to apply for work from home')
      return
    }

    try {
      dispatch(clearWorkFromHomeMutation())
      const result = await dispatch(applyWorkFromHomeRecord(formData)).unwrap()
      const applied = result as WorkFromHomeRow
      setHistory((prev) => [applied, ...prev])
      if (normalizedRole === 'EMPLOYEE') {
        dispatch(fetchMyWorkFromHomeRecords({ limit: 50, offset: 0 }))
      }
      toast.success('Work from home applied successfully')
      setFormData(initialFormData)
    } catch (err) {
      console.error('applyWorkFromHomeRecord failed', err)
      const msg =
        typeof err === 'string'
          ? err
          : (err as { message?: string })?.message ?? (mutationError ?? 'Failed to apply work from home')
      toast.error(msg)
    }
  }

  useEffect(() => {
    if (!role) return

    const isAdmin = normalizedRole === 'ADMIN'
    const isEmployee = normalizedRole === 'EMPLOYEE'
    if (!isAdmin && !isEmployee) return

    let isMounted = true
    setListLoading(true)
    dispatch(clearWorkFromHomeList())
    const listPromise = isAdmin
      ? dispatch(fetchWorkFromHomeRecords({ limit: 50, offset: 0 }))
      : dispatch(fetchMyWorkFromHomeRecords({ limit: 50, offset: 0 }))

    listPromise
      .unwrap()
      .catch((err) => {
        console.error('fetchWorkFromHomeRecords failed', err)
        toast.error('Failed to load work from home requests')
      })
      .finally(() => {
        if (isMounted) setListLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [dispatch, role, normalizedRole])

  useEffect(() => {
    if (selectedId == null) return
    const source = normalizedRole === 'ADMIN' ? normalizedRecords : normalizedRecords
    const row = source.find((r) => r.id === selectedId)
    if (!row) return
    setSelectedRow((prev) => (prev && prev.id === selectedId ? { ...row, ...prev } : row))
  }, [normalizedHistory, normalizedRecords, normalizedRole, selectedId])

  const handleSelect = (row: WorkFromHomeRow) => {
    if (row.id == null) return
    setSelectedId(row.id)
    setSelectedRow(row)
  }

  const updateRowStatus = async (requestId: number, nextStatus: 'approved' | 'rejected') => {
    try {
      dispatch(clearWorkFromHomeStatusMutation())
      const result = await dispatch(
        updateWorkFromHomeStatusRecord({
          requestId,
          payload: { status: nextStatus },
        }),
      ).unwrap()

      const rawNext =
        (result as Record<string, unknown>)?.status ?? (result as Record<string, unknown>)?.approval_status
      const normalizedNext =
        typeof rawNext === 'string' && rawNext.trim() ? rawNext.trim().toLowerCase() : nextStatus

      setSelectedRow((prev) =>
        prev && prev.id === requestId
          ? {
              ...prev,
              status: normalizedNext,
              approval_status: normalizedNext,
            }
          : prev,
      )
      if (normalizedRole === 'ADMIN') {
        // reflect updated status in store-backed list via local replacement
        setDetailLoading(true)
        setTimeout(() => {
          setDetailLoading(false)
        }, 250)
        // soft refresh: fetch latest list
        dispatch(fetchWorkFromHomeRecords({ limit: 50, offset: 0 }))
      }

      toast.success(`Work from home ${normalizedNext}`)
    } catch (err) {
      console.error('updateRowStatus failed', err)
      const msg =
        typeof err === 'string'
          ? err
          : (err as { message?: string })?.message ?? 'Failed to update work from home status'
      toast.error(msg)
    }
  }

  return (
    <div className="grid h-[calc(100vh-72px-32px)] gap-6 overflow-hidden lg:grid-cols-[300px_1fr]">
      <SharedSidebar
        title="Work From Home"
        subtitle="Apply and track your requests"
        showAction={false}
        childrenCreate={
          <div className="space-y-3">
            {isAdmin ? (
              <p className="text-xs text-[#9CB0CF]">Admin can review requests from the list below.</p>
            ) : (
              <>
                {!canApply && (
                  <p className="text-xs text-red-300">You are not allowed to apply for work from home.</p>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="mb-1 text-xs text-[#9CB0CF]">Start</p>
                      <input
                        type="date"
                        name="startDate"
                        value={formData.startDate}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-[#2A3A5A] bg-[#1A2A45] px-2 py-2 text-xs text-white placeholder:text-[#9CB0CF] disabled:opacity-60"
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
                        className="w-full rounded-xl border border-[#2A3A5A] bg-[#1A2A45] px-2 py-2 text-xs text-white placeholder:text-[#9CB0CF] disabled:opacity-60"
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
                    {mutationStatus === 'loading' ? 'Applying...' : 'Apply Work From Home'}
                  </button>

                  {mutationError && <p className="text-xs text-red-300">{mutationError}</p>}
                </form>
              </>
            )}
          </div>
        }
        childrenList={
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-[#F5F8FF]">Request History</p>
              <p className="text-[11px] text-[#9CB0CF]">{normalizedRecords.length} requests</p>
            </div>

            {listLoading || listStatus === 'loading' ? (
              <p className="text-xs text-[#9CB0CF]">Loading work from home requests...</p>
            ) : listError ? (
              <p className="text-xs text-red-300">{listError}</p>
            ) : normalizedRole === 'ADMIN' ? (
              normalizedRecords.length === 0 ? (
                <p className="text-xs text-[#9CB0CF]">No work from home requests yet.</p>
              ) : (
                <div className="space-y-2">
                  {normalizedRecords.map((row) => {
                    const isSelected = selectedId != null && row.id === selectedId
                    const canSelect = row.id != null
                    return (
                    <button
                      key={row.id ?? `${row.startDate}-${row.endDate}`}
                      type="button"
                      onClick={() => handleSelect(row)}
                      disabled={!canSelect}
                      className={`w-full rounded-2xl border border-[#2A3A5A] px-3 py-2 text-left text-[11px] transition hover:bg-[#223558] ${
                        isSelected ? 'bg-[#223558] text-white' : 'bg-[#1A2A45] text-[#F5F8FF]'
                      } disabled:opacity-60`}
                    >
                      <p className="font-semibold">
                        {safeText(row.startDate).slice(0, 10)} - {safeText(row.endDate).slice(0, 10)}
                      </p>
                      <p className="text-[11px] text-[#9CB0CF]">{safeText(row.reason)}</p>
                      <p className="mt-1 text-[11px] font-semibold text-[#9CB0CF]">Status: {safeText(row.status)}</p>
                    </button>
                  )})}
                </div>
              )
            ) : (
              normalizedRecords.length === 0 ? (
                <p className="text-xs text-[#9CB0CF]">No work from home requests yet.</p>
              ) : (
                <div className="space-y-2">
                  {normalizedRecords.map((row) => {
                    const isSelected = selectedId != null && row.id === selectedId
                    const canSelect = row.id != null
                    return (
                    <button
                      key={row.id ?? `${row.startDate}-${row.endDate}`}
                      type="button"
                      onClick={() => handleSelect(row)}
                      disabled={!canSelect}
                      className={`w-full rounded-2xl border border-[#2A3A5A] px-3 py-2 text-left text-[11px] transition hover:bg-[#223558] ${
                        isSelected ? 'bg-[#223558] text-white' : 'bg-[#1A2A45] text-[#F5F8FF]'
                      } disabled:opacity-60`}
                    >
                      <p className="font-semibold">
                        {safeText(row.startDate).slice(0, 10)} - {safeText(row.endDate).slice(0, 10)}
                      </p>
                      <p className="text-[11px] text-[#9CB0CF]">{safeText(row.reason)}</p>
                      <p className="mt-1 text-[11px] font-semibold text-[#9CB0CF]">Status: {safeText(row.status)}</p>
                    </button>
                  )})}
                </div>
              )
            )}
          </div>
        }
      />

      <section className="h-full overflow-hidden rounded-2xl bg-[#0F1C2E] text-[#F5F8FF] ring-1 ring-[#2A3A5A] p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Work From Home</h1>
            <p className="text-sm text-[#9CB0CF]">Submit your request from the sidebar.</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-[#2A3A5A] bg-[#1A2A45] p-4">
          {selectedRow ? (
            (() => {
              const statusLower = typeof selectedRow.status === 'string' ? selectedRow.status.toLowerCase() : ''
              const isFinal = statusLower === 'approved' || statusLower === 'rejected'
              const canReview = normalizedRole === 'ADMIN' && !isFinal && selectedRow.id != null

              return (
                <div className="grid gap-4 md:grid-cols-2">
                  {detailLoading && <p className="md:col-span-2 text-xs text-[#9CB0CF]">Refreshing...</p>}
                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3">
                    <p className="text-xs text-[#9CB0CF]">Record ID</p>
                    <p className="font-semibold text-[#F5F8FF]">{safeText(selectedRow.id)}</p>
                  </div>
                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3">
                    <p className="text-xs text-[#9CB0CF]">Status</p>
                    <p className="mt-1 font-semibold text-[#F5F8FF]">{safeText(selectedRow.status)}</p>
                  </div>
                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3">
                    <p className="text-xs text-[#9CB0CF]">Start</p>
                    <p className="font-semibold text-[#F5F8FF]">{safeText(selectedRow.startDate).slice(0, 10)}</p>
                  </div>
                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3">
                    <p className="text-xs text-[#9CB0CF]">End</p>
                    <p className="font-semibold text-[#F5F8FF]">{safeText(selectedRow.endDate).slice(0, 10)}</p>
                  </div>
                  <div className="rounded-2xl border border-[#2A3A5A] bg-[#0F1C2E] px-4 py-3 md:col-span-2">
                    <p className="text-xs text-[#9CB0CF]">Reason</p>
                    <p className="mt-1 font-semibold text-[#F5F8FF]">{safeText(selectedRow.reason)}</p>
                  </div>

                  <div className="flex items-end justify-end md:col-span-2">
                    {normalizedRole === 'ADMIN' ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => selectedRow.id != null && updateRowStatus(selectedRow.id, 'approved')}
                          disabled={statusMutationStatus === 'loading' || !canReview}
                          className="rounded-xl bg-[#22C55E] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#16A34A] disabled:opacity-60"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => selectedRow.id != null && updateRowStatus(selectedRow.id, 'rejected')}
                          disabled={statusMutationStatus === 'loading' || !canReview}
                          className="rounded-xl bg-[#EF4444] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#DC2626] disabled:opacity-60"
                        >
                          Reject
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
              <p className="text-sm font-semibold">Request Details</p>
              <p className="mt-2 text-sm text-[#9CB0CF]">
                Click a request from the left list to view details.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

export default WorkFromHome
