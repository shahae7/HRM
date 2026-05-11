export type LeaveApplyPayload = {
  leaveType: string
  startDate: string // yyyy-mm-dd
  endDate: string // yyyy-mm-dd
  reason: string
}

export type LeaveStatusUpdatePayload = {
  status: 'approved' | 'rejected'
}

export type LeaveApplyResponse = {
  success?: boolean
  detail?: string
  message?: string
  id?: number
  [key: string]: unknown
}

export type LeaveState = {
  mutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  mutationError: string | null
  lastApplied: LeaveApplyResponse | null
  statusMutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  statusMutationError: string | null
}
