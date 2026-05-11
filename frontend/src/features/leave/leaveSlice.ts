import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { LeaveApplyPayload, LeaveApplyResponse, LeaveState } from './leaveType'
import { applyLeave, updateLeaveStatus } from '@/services/leaveService'

function formatThunkError(error: unknown): string {
  const err = error as { response?: { data?: { detail?: unknown } }; message?: string }
  const detail = err?.response?.data?.detail

  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item: unknown) => {
        if (typeof item === 'string') return item
        if (!item || typeof item !== 'object') return ''
        const o = item as Record<string, unknown>
        const loc = Array.isArray(o.loc) ? o.loc.filter((p) => p !== 'body').join('.') : ''
        const msg = (o.msg ?? o.message) as unknown
        const msgStr = typeof msg === 'string' ? msg : ''
        return loc && msgStr ? `${loc}: ${msgStr}` : msgStr
      })
      .filter(Boolean)
      .join(', ')
  }

  if (detail != null && typeof detail === 'object') {
    return JSON.stringify(detail)
  }

  return err?.message || 'Request failed'
}

const initialState: LeaveState = {
  mutationStatus: 'idle',
  mutationError: null,
  lastApplied: null,
  statusMutationStatus: 'idle',
  statusMutationError: null,
}

export const applyLeaveRecord = createAsyncThunk<LeaveApplyResponse, LeaveApplyPayload>(
  'leave/apply',
  async (payload, { rejectWithValue }) => {
    try {
      return await applyLeave(payload)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to apply leave')
    }
  }
)

type UpdateLeaveStatusArgs = {
  leaveId: number
  payload: { status: 'approved' | 'rejected' }
}

export const updateLeaveStatusRecord = createAsyncThunk<LeaveApplyResponse, UpdateLeaveStatusArgs>(
  'leave/updateStatus',
  async ({ leaveId, payload }, { rejectWithValue }) => {
    try {
      return await updateLeaveStatus(leaveId, payload)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to update leave status')
    }
  },
)

const leaveSlice = createSlice({
  name: 'leave',
  initialState,
  reducers: {
    clearLeaveMutation(state) {
      state.mutationStatus = 'idle'
      state.mutationError = null
    },
    clearLeaveStatusMutation(state) {
      state.statusMutationStatus = 'idle'
      state.statusMutationError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(applyLeaveRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(applyLeaveRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.lastApplied = action.payload
      })
      .addCase(applyLeaveRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to apply leave'
      })
      .addCase(updateLeaveStatusRecord.pending, (state) => {
        state.statusMutationStatus = 'loading'
        state.statusMutationError = null
      })
      .addCase(updateLeaveStatusRecord.fulfilled, (state) => {
        state.statusMutationStatus = 'succeeded'
      })
      .addCase(updateLeaveStatusRecord.rejected, (state, action) => {
        state.statusMutationStatus = 'failed'
        state.statusMutationError = (action.payload as string) || 'Failed to update leave status'
      })
  },
})

export const { clearLeaveMutation, clearLeaveStatusMutation } = leaveSlice.actions
export default leaveSlice.reducer
