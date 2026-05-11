import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { StackCreatePayload, StackDetail, StackListResponse, StackState } from './stackTypes'
import { createStack, deleteStack, fetchStackById, fetchStacks, updateStack } from '@/services/stackService'

const initialState: StackState = {
  list: [],
  listStatus: 'idle',
  listError: null,
  selectedId: null,
  detail: null,
  detailStatus: 'idle',
  detailError: null,
  mutationStatus: 'idle',
  mutationError: null,
}

export const loadStacks = createAsyncThunk<StackListResponse>(
  'stack/loadStacks',
  async (_, { rejectWithValue }) => {
    try {
      return await fetchStacks()
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to load stacks')
    }
  }
)

export const loadStackDetail = createAsyncThunk<StackDetail, number>(
  'stack/loadStackDetail',
  async (stackId, { rejectWithValue }) => {
    try {
      return await fetchStackById(stackId)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to load stack')
    }
  }
)

export const createStackRecord = createAsyncThunk<StackDetail, StackCreatePayload>(
  'stack/createStack',
  async (payload, { rejectWithValue }) => {
    try {
      return await createStack(payload)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to create stack')
    }
  }
)

export const updateStackRecord = createAsyncThunk<StackDetail, { stackId: number; payload: StackCreatePayload }>(
  'stack/updateStack',
  async ({ stackId, payload }, { rejectWithValue }) => {
    try {
      return await updateStack(stackId, payload)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to update stack')
    }
  }
)

export const deleteStackRecord = createAsyncThunk<{ success: boolean }, number>(
  'stack/deleteStack',
  async (stackId, { rejectWithValue }) => {
    try {
      return await deleteStack(stackId)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to delete stack')
    }
  }
)

const stackSlice = createSlice({
  name: 'stack',
  initialState,
  reducers: {
    selectStack(state, action) {
      state.selectedId = action.payload as number
    },
    clearStackDetail(state) {
      state.detail = null
      state.detailStatus = 'idle'
      state.detailError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadStacks.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(loadStacks.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.list = action.payload.data
      })
      .addCase(loadStacks.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = (action.payload as string) || 'Failed to load stacks'
      })
      .addCase(loadStackDetail.pending, (state) => {
        state.detailStatus = 'loading'
      })
      .addCase(loadStackDetail.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded'
        state.detail = action.payload
      })
      .addCase(loadStackDetail.rejected, (state, action) => {
        state.detailStatus = 'failed'
        state.detailError = (action.payload as string) || 'Failed to load stack'
      })
      .addCase(createStackRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(createStackRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.list = [action.payload, ...state.list]
      })
      .addCase(createStackRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to create stack'
      })
      .addCase(updateStackRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.detail = action.payload
        state.list = state.list.map((stack) => (stack.id === action.payload.id ? action.payload : stack))
      })
      .addCase(deleteStackRecord.fulfilled, (state) => {
        state.mutationStatus = 'succeeded'
        if (state.selectedId) {
          state.list = state.list.filter((stack) => stack.id !== state.selectedId)
          state.selectedId = null
          state.detail = null
        }
      })
  },
})

export const { selectStack, clearStackDetail } = stackSlice.actions
export default stackSlice.reducer
