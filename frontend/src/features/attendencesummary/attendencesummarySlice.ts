import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type {
  AttendanceSummaryCreatePayload,
  AttendanceSummaryDetail,
  AttendanceSummaryListQuery,
  AttendanceSummaryListResponse,
  AttendanceSummaryState,
} from './attendencesummaryTypes'
import {
  createAttendanceSummary,
  deleteAttendanceSummary,
  fetchAttendanceSummaries,
  updateAttendanceSummary,
} from '@/services/attendencesummaryService'

function formatThunkError(error: unknown): string {
  const err = error as { response?: { data?: { detail?: unknown } }; message?: string }
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item: { msg?: string }) => item?.msg)
      .filter(Boolean)
      .join(', ')
  }
  if (detail != null && typeof detail === 'object') {
    return JSON.stringify(detail)
  }
  return err?.message || 'Request failed'
}

const defaultQuery = (): AttendanceSummaryListQuery => {
  const d = new Date()
  return {
    month: d.getMonth() + 1,
    year: d.getFullYear(),
    limit: 50,
    offset: 0,
  }
}

const initialState: AttendanceSummaryState = {
  list: [],
  listStatus: 'idle',
  listError: null,
  listQuery: defaultQuery(),
  selectedId: null,
  lastCreated: null,
  mutationStatus: 'idle',
  mutationError: null,
}

export const loadAttendanceSummaries = createAsyncThunk<
  AttendanceSummaryListResponse,
  AttendanceSummaryListQuery
>('attendanceSummary/loadList', async (params, { rejectWithValue }) => {
  try {
    return await fetchAttendanceSummaries(params)
  } catch (error: unknown) {
    return rejectWithValue(formatThunkError(error) || 'Failed to load attendance summaries')
  }
})

export const createAttendanceSummaryRecord = createAsyncThunk<
  AttendanceSummaryDetail,
  AttendanceSummaryCreatePayload
>('attendanceSummary/create', async (payload, { rejectWithValue }) => {
  try {
    return await createAttendanceSummary(payload)
  } catch (error: unknown) {
    return rejectWithValue(formatThunkError(error) || 'Failed to save attendance summary')
  }
})

export const updateAttendanceSummaryRecord = createAsyncThunk<
  AttendanceSummaryDetail,
  { id: number; payload: AttendanceSummaryCreatePayload }
>('attendanceSummary/update', async ({ id, payload }, { rejectWithValue }) => {
  try {
    return await updateAttendanceSummary(id, payload)
  } catch (error: unknown) {
    return rejectWithValue(formatThunkError(error) || 'Failed to update attendance summary')
  }
})

export const deleteAttendanceSummaryRecord = createAsyncThunk<void, number>(
  'attendanceSummary/delete',
  async (id, { rejectWithValue }) => {
    try {
      await deleteAttendanceSummary(id)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to delete attendance summary')
    }
  }
)

const attendanceSummarySlice = createSlice({
  name: 'attendanceSummary',
  initialState,
  reducers: {
    selectAttendanceSummary(state, action) {
      state.selectedId = action.payload as number
    },
    clearAttendanceSummarySelection(state) {
      state.selectedId = null
    },
    setAttendanceSummaryListQuery(state, action) {
      state.listQuery = { ...state.listQuery, ...action.payload }
    },
    clearAttendanceSummaryMutation(state) {
      state.mutationStatus = 'idle'
      state.mutationError = null
    },
    clearLastCreatedAttendanceSummary(state) {
      state.lastCreated = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadAttendanceSummaries.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(loadAttendanceSummaries.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.list = action.payload.data
        state.listQuery = {
          month: action.meta.arg.month,
          year: action.meta.arg.year,
          limit: action.meta.arg.limit,
          offset: action.meta.arg.offset,
        }
      })
      .addCase(loadAttendanceSummaries.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = (action.payload as string) || 'Failed to load attendance summaries'
      })
      .addCase(createAttendanceSummaryRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(createAttendanceSummaryRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.lastCreated = action.payload
      })
      .addCase(createAttendanceSummaryRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to save attendance summary'
      })
      .addCase(updateAttendanceSummaryRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(updateAttendanceSummaryRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.mutationError = null
        const row = action.payload
        state.list = state.list.map((r) => (r.id === row.id ? row : r))
      })
      .addCase(updateAttendanceSummaryRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to update attendance summary'
      })
      .addCase(deleteAttendanceSummaryRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(deleteAttendanceSummaryRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.mutationError = null
        const id = action.meta.arg
        state.list = state.list.filter((r) => r.id !== id)
        if (state.selectedId === id) {
          state.selectedId = null
        }
      })
      .addCase(deleteAttendanceSummaryRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to delete attendance summary'
      })
  },
})

export const {
  selectAttendanceSummary,
  clearAttendanceSummarySelection,
  setAttendanceSummaryListQuery,
  clearAttendanceSummaryMutation,
  clearLastCreatedAttendanceSummary,
} = attendanceSummarySlice.actions
export default attendanceSummarySlice.reducer
