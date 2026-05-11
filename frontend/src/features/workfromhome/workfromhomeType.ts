export type WorkFromHomeApplyPayload = {
  startDate: string
  endDate: string
  reason: string
}

export type WorkFromHomeApplyResponse = {
  id?: number
  startDate?: string
  endDate?: string
  reason?: string
  status?: string
  // backend snake_case
  start_date?: string
  end_date?: string
  approval_status?: string
}

export type WorkFromHomeStatusUpdatePayload = {
  status: 'approved' | 'rejected'
}

export type WorkFromHomeState = {
  mutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  mutationError: string | null
  lastApplied: WorkFromHomeApplyResponse | null
  listStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  listError: string | null
  records: WorkFromHomeApplyResponse[]
  statusMutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  statusMutationError: string | null
}
