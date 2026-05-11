import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type {
  WorkFromHomeApplyPayload,
  WorkFromHomeApplyResponse,
  WorkFromHomeState,
  WorkFromHomeStatusUpdatePayload,
} from './workfromhomeType'
import { applyWorkFromHome, fetchMyWorkFromHome, fetchWorkFromHome, updateWorkFromHomeStatus } from '@/services/workfromhomeService'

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

const initialState: WorkFromHomeState = {
  mutationStatus: 'idle',
  mutationError: null,
  lastApplied: null,
  listStatus: 'idle',
  listError: null,
  records: [],
  statusMutationStatus: 'idle',
  statusMutationError: null,
}

export const applyWorkFromHomeRecord = createAsyncThunk<WorkFromHomeApplyResponse, WorkFromHomeApplyPayload>(
  'workfromhome/apply',
  async (payload, { rejectWithValue }) => {
    try {
      return await applyWorkFromHome(payload)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to apply work from home')
    }
  }
)

export const fetchWorkFromHomeRecords = createAsyncThunk<WorkFromHomeApplyResponse[], { limit?: number; offset?: number }>(
  'workfromhome/fetch',
  async (params, { rejectWithValue }) => {
    try {
      return await fetchWorkFromHome(params)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to load work from home requests')
    }
  }
)

export const fetchMyWorkFromHomeRecords = createAsyncThunk<WorkFromHomeApplyResponse[], { limit?: number; offset?: number }>(
  'workfromhome/fetchMy',
  async (params, { rejectWithValue }) => {
    try {
      return await fetchMyWorkFromHome(params)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to load your work from home requests')
    }
  },
)

type UpdateWorkFromHomeStatusArgs = {
  requestId: number
  payload: WorkFromHomeStatusUpdatePayload
}

export const updateWorkFromHomeStatusRecord = createAsyncThunk<WorkFromHomeApplyResponse, UpdateWorkFromHomeStatusArgs>(
  'workfromhome/updateStatus',
  async ({ requestId, payload }, { rejectWithValue }) => {
    try {
      return await updateWorkFromHomeStatus(requestId, payload)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to update work from home status')
    }
  },
)

const workFromHomeSlice = createSlice({
  name: 'workfromhome',
  initialState,
  reducers: {
    clearWorkFromHomeMutation(state) {
      state.mutationStatus = 'idle'
      state.mutationError = null
    },
    clearWorkFromHomeList(state) {
      state.listStatus = 'idle'
      state.listError = null
    },
    clearWorkFromHomeStatusMutation(state) {
      state.statusMutationStatus = 'idle'
      state.statusMutationError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(applyWorkFromHomeRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(applyWorkFromHomeRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.lastApplied = action.payload
      })
      .addCase(applyWorkFromHomeRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to apply work from home'
      })
      .addCase(fetchWorkFromHomeRecords.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(fetchWorkFromHomeRecords.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.records = action.payload
      })
      .addCase(fetchWorkFromHomeRecords.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = (action.payload as string) || 'Failed to load work from home requests'
      })
      .addCase(fetchMyWorkFromHomeRecords.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(fetchMyWorkFromHomeRecords.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.records = action.payload
      })
      .addCase(fetchMyWorkFromHomeRecords.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = (action.payload as string) || 'Failed to load your work from home requests'
      })
      .addCase(updateWorkFromHomeStatusRecord.pending, (state) => {
        state.statusMutationStatus = 'loading'
        state.statusMutationError = null
      })
      .addCase(updateWorkFromHomeStatusRecord.fulfilled, (state) => {
        state.statusMutationStatus = 'succeeded'
      })
      .addCase(updateWorkFromHomeStatusRecord.rejected, (state, action) => {
        state.statusMutationStatus = 'failed'
        state.statusMutationError = (action.payload as string) || 'Failed to update work from home status'
      })
  },
})

export const { clearWorkFromHomeMutation, clearWorkFromHomeList, clearWorkFromHomeStatusMutation } =
  workFromHomeSlice.actions
export default workFromHomeSlice.reducer
