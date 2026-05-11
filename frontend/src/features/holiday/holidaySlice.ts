import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type {
  HolidayCreatePayload,
  HolidayDetail,
  HolidayListQuery,
  HolidayListResponse,
  HolidayState,
} from './holidayType'
import { createHoliday, fetchHolidays } from '@/services/holidayService'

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

const defaultQuery = (): HolidayListQuery => {
  const d = new Date()
  return {
    month: d.getMonth() + 1,
    year: d.getFullYear(),
    limit: 50,
    offset: 0,
  }
}

const initialState: HolidayState = {
  list: [],
  listStatus: 'idle',
  listError: null,
  listQuery: defaultQuery(),
  selectedId: null,
  lastCreated: null,
  mutationStatus: 'idle',
  mutationError: null,
}

export const loadHolidays = createAsyncThunk<HolidayListResponse, HolidayListQuery>(
  'holiday/loadList',
  async (params, { rejectWithValue }) => {
    try {
      return await fetchHolidays(params)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to load holidays')
    }
  }
)

export const createHolidayRecord = createAsyncThunk<HolidayDetail, HolidayCreatePayload>(
  'holiday/create',
  async (payload, { rejectWithValue }) => {
    try {
      return await createHoliday(payload)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to create holiday')
    }
  }
)

const holidaySlice = createSlice({
  name: 'holiday',
  initialState,
  reducers: {
    selectHoliday(state, action) {
      state.selectedId = action.payload as number
    },
    clearHolidaySelection(state) {
      state.selectedId = null
    },
    clearHolidayMutation(state) {
      state.mutationStatus = 'idle'
      state.mutationError = null
    },
    clearLastCreatedHoliday(state) {
      state.lastCreated = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadHolidays.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(loadHolidays.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.list = action.payload.data
        state.listQuery = {
          month: action.meta.arg.month,
          year: action.meta.arg.year,
          limit: action.meta.arg.limit,
          offset: action.meta.arg.offset,
        }
      })
      .addCase(loadHolidays.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = (action.payload as string) || 'Failed to load holidays'
      })
      .addCase(createHolidayRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(createHolidayRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.lastCreated = action.payload
        state.list = [action.payload, ...state.list.filter((h) => h.id !== action.payload.id)]
        state.selectedId = action.payload.id
      })
      .addCase(createHolidayRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to create holiday'
      })
  },
})

export const { selectHoliday, clearHolidaySelection, clearHolidayMutation, clearLastCreatedHoliday } =
  holidaySlice.actions
export default holidaySlice.reducer
