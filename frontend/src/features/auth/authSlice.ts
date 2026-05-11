import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { AuthState, LoginPayload, LoginResponse } from './authTypes'
import { loginRequest } from '@/services/authService'
import { ACCESS_TOKEN_KEY, AUTH_USER_KEY } from '@/constant/api.constant'
import { localStorageTokenGet, localStorageTokenRemove, localStorageTokenSet } from '@/utils/storageToken'

const initialState: AuthState = {
  accessToken: (localStorageTokenGet(ACCESS_TOKEN_KEY) as string | null) ?? null,
  user: (localStorageTokenGet(AUTH_USER_KEY) as AuthState['user']) ?? null,
  status: 'idle',
  error: null,
}

export const login = createAsyncThunk<LoginResponse, LoginPayload>(
  'auth/login',
  async (payload, { rejectWithValue }) => {
    try {
      return await loginRequest(payload)
    } catch (error: any) {
      const message = error?.response?.data?.detail || 'Login failed'
      return rejectWithValue(message)
    }
  }
)

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.accessToken = null
      state.user = null
      state.status = 'idle'
      state.error = null
      localStorageTokenRemove(ACCESS_TOKEN_KEY)
      localStorageTokenRemove(AUTH_USER_KEY)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.accessToken = action.payload.access_token
        state.user = action.payload.user
        localStorageTokenSet(ACCESS_TOKEN_KEY, action.payload.access_token)
        localStorageTokenSet(AUTH_USER_KEY, action.payload.user)
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed'
        state.error = (action.payload as string) || 'Login failed'
      })
  },
})

export const { logout } = authSlice.actions
export default authSlice.reducer

