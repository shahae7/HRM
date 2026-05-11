import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { UserProfileDetail, UsersState } from './usersType'
import { fetchUserById } from '@/services/usersService'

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

const initialState: UsersState = {
  profile: null,
  status: 'idle',
  error: null,
}

export const loadUserProfile = createAsyncThunk<UserProfileDetail, number>(
  'users/loadProfile',
  async (userId, { rejectWithValue }) => {
    try {
      return await fetchUserById(userId)
    } catch (error: unknown) {
      return rejectWithValue(formatThunkError(error) || 'Failed to load user')
    }
  }
)

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    clearUserProfile(state) {
      state.profile = null
      state.status = 'idle'
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadUserProfile.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loadUserProfile.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.profile = action.payload
      })
      .addCase(loadUserProfile.rejected, (state, action) => {
        state.status = 'failed'
        state.error = (action.payload as string) || 'Failed to load user'
      })
  },
})

export const { clearUserProfile } = usersSlice.actions
export default usersSlice.reducer
