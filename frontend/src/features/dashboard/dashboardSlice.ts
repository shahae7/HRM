import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { DashboardSnapshot, DashboardState } from '@/features/dashboard/dashboardType'
import { fetchDashboard } from '@/services/dashboardService'

function formatThunkError(error: unknown): string {
  const err = error as { response?: { data?: { detail?: unknown } }; message?: string }
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item: { loc?: unknown[]; msg?: string; message?: string }) => {
        if (typeof item !== 'object' || item === null) return String(item)
        const msg = item.msg ?? item.message ?? ''
        const loc = Array.isArray(item.loc)
          ? item.loc.filter((p) => p !== 'body').join('.')
          : ''
        return loc ? `${loc}: ${msg}` : msg
      })
      .filter(Boolean)
      .join(', ')
  }
  if (detail != null && typeof detail === 'object') {
    return JSON.stringify(detail)
  }
  return err?.message || 'Request failed'
}

const initialState: DashboardState = {
  snapshot: null,
  status: 'idle',
  error: null,
}

export const loadDashboard = createAsyncThunk<DashboardSnapshot>(
  'dashboard/load',
  async (_, { rejectWithValue }) => {
    try {
      return await fetchDashboard()
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to load dashboard')
    }
  }
)

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearDashboardError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadDashboard.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loadDashboard.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.snapshot = action.payload
      })
      .addCase(loadDashboard.rejected, (state, action) => {
        state.status = 'failed'
        state.error = (action.payload as string) || 'Failed to load dashboard'
      })
  },
})

export const { clearDashboardError } = dashboardSlice.actions
export default dashboardSlice.reducer
