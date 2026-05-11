import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { DepartmentCreatePayload, DepartmentDetail, DepartmentListResponse, DepartmentState } from './departmentTypes'
import { createDepartment, deleteDepartment, fetchDepartmentById, fetchDepartments, updateDepartment } from '@/services/departmentService'

const initialState: DepartmentState = {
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

export const loadDepartments = createAsyncThunk<DepartmentListResponse>(
  'department/loadDepartments',
  async (_, { rejectWithValue }) => {
    try {
      return await fetchDepartments()
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to load departments')
    }
  }
)

export const loadDepartmentDetail = createAsyncThunk<DepartmentDetail, number>(
  'department/loadDepartmentDetail',
  async (deptId, { rejectWithValue }) => {
    try {
      return await fetchDepartmentById(deptId)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to load department')
    }
  }
)

export const createDepartmentRecord = createAsyncThunk<DepartmentDetail, DepartmentCreatePayload>(
  'department/createDepartment',
  async (payload, { rejectWithValue }) => {
    try {
      return await createDepartment(payload)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to create department')
    }
  }
)

export const updateDepartmentRecord = createAsyncThunk<DepartmentDetail, { deptId: number; payload: DepartmentCreatePayload }>(
  'department/updateDepartment',
  async ({ deptId, payload }, { rejectWithValue }) => {
    try {
      return await updateDepartment(deptId, payload)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to update department')
    }
  }
)

export const deleteDepartmentRecord = createAsyncThunk<{ success: boolean }, number>(
  'department/deleteDepartment',
  async (deptId, { rejectWithValue }) => {
    try {
      return await deleteDepartment(deptId)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to delete department')
    }
  }
)

const departmentSlice = createSlice({
  name: 'department',
  initialState,
  reducers: {
    selectDepartment(state, action) {
      state.selectedId = action.payload as number
    },
    clearDepartmentDetail(state) {
      state.detail = null
      state.detailStatus = 'idle'
      state.detailError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadDepartments.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(loadDepartments.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.list = action.payload.data
      })
      .addCase(loadDepartments.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = (action.payload as string) || 'Failed to load departments'
      })
      .addCase(loadDepartmentDetail.pending, (state) => {
        state.detailStatus = 'loading'
      })
      .addCase(loadDepartmentDetail.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded'
        state.detail = action.payload
      })
      .addCase(loadDepartmentDetail.rejected, (state, action) => {
        state.detailStatus = 'failed'
        state.detailError = (action.payload as string) || 'Failed to load department'
      })
      .addCase(createDepartmentRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(createDepartmentRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.list = [action.payload, ...state.list]
      })
      .addCase(createDepartmentRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to create department'
      })
      .addCase(updateDepartmentRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.detail = action.payload
        state.list = state.list.map((dept) => (dept.id === action.payload.id ? action.payload : dept))
      })
      .addCase(deleteDepartmentRecord.fulfilled, (state) => {
        state.mutationStatus = 'succeeded'
        if (state.selectedId) {
          state.list = state.list.filter((dept) => dept.id !== state.selectedId)
          state.selectedId = null
          state.detail = null
        }
      })
  },
})

export const { selectDepartment, clearDepartmentDetail } = departmentSlice.actions
export default departmentSlice.reducer
