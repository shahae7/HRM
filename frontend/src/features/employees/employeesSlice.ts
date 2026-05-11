import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type {
  EmployeesState,
  EmployeeListResponse,
  EmployeeDetail,
  EmployeeCreatePayload,
} from './employeesTypes'
import {
  createEmployee,
  deleteEmployee,
  fetchEmployeeById,
  fetchEmployees,
  updateEmployee,
} from '@/services/employeeService'

const initialState: EmployeesState = {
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

export const loadEmployees = createAsyncThunk<EmployeeListResponse>(
  'employees/loadEmployees',
  async (_, { rejectWithValue }) => {
    try {
      return await fetchEmployees()
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to load employees')
    }
  }
)

export const loadEmployeeDetail = createAsyncThunk<EmployeeDetail, number>(
  'employees/loadEmployeeDetail',
  async (empId, { rejectWithValue }) => {
    try {
      return await fetchEmployeeById(empId)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to load employee details')
    }
  }
)

export const createEmployeeRecord = createAsyncThunk<EmployeeDetail, EmployeeCreatePayload>(
  'employees/createEmployee',
  async (payload, { rejectWithValue }) => {
    try {
      return await createEmployee(payload)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to create employee')
    }
  }
)

export const updateEmployeeRecord = createAsyncThunk<
  EmployeeDetail,
  { empId: number; payload: Partial<EmployeeDetail> }
>('employees/updateEmployee', async ({ empId, payload }, { rejectWithValue }) => {
  try {
    return await updateEmployee(empId, payload)
  } catch (error: any) {
    return rejectWithValue(error?.response?.data?.detail || 'Failed to update employee')
  }
})

export const deleteEmployeeRecord = createAsyncThunk<{ success: boolean }, number>(
  'employees/deleteEmployee',
  async (empId, { rejectWithValue }) => {
    try {
      return await deleteEmployee(empId)
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.detail || 'Failed to delete employee')
    }
  }
)

const employeesSlice = createSlice({
  name: 'employees',
  initialState,
  reducers: {
    selectEmployee(state, action) {
      state.selectedId = action.payload as number
    },
    clearEmployeeDetail(state) {
      state.detail = null
      state.detailStatus = 'idle'
      state.detailError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadEmployees.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(loadEmployees.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.list = action.payload.data
        state.listError = null
      })
      .addCase(loadEmployees.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = (action.payload as string) || 'Failed to load employees'
      })
      .addCase(loadEmployeeDetail.pending, (state) => {
        state.detailStatus = 'loading'
        state.detailError = null
      })
      .addCase(loadEmployeeDetail.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded'
        state.detail = action.payload
        state.detailError = null
      })
      .addCase(loadEmployeeDetail.rejected, (state, action) => {
        state.detailStatus = 'failed'
        state.detailError = (action.payload as string) || 'Failed to load employee details'
      })
      .addCase(createEmployeeRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(createEmployeeRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.mutationError = null
        state.list = [
          {
            id: action.payload.employee_id,
            name: action.payload.full_name,
            email: action.payload.email,
            user_id: 0,
            designation: action.payload.employment_details.designation,
            department: action.payload.employment_details.department,
            stack: action.payload.employment_details.stack.join(', '),
            created_at: action.payload.system_info.created_at,
          },
          ...state.list,
        ]
      })
      .addCase(createEmployeeRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to create employee'
      })
      .addCase(updateEmployeeRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(updateEmployeeRecord.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.mutationError = null
        state.detail = action.payload
      })
      .addCase(updateEmployeeRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to update employee'
      })
      .addCase(deleteEmployeeRecord.pending, (state) => {
        state.mutationStatus = 'loading'
        state.mutationError = null
      })
      .addCase(deleteEmployeeRecord.fulfilled, (state) => {
        state.mutationStatus = 'succeeded'
        state.mutationError = null
        if (state.selectedId) {
          state.list = state.list.filter((employee) => employee.id !== state.selectedId)
          state.selectedId = null
          state.detail = null
        }
      })
      .addCase(deleteEmployeeRecord.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.mutationError = (action.payload as string) || 'Failed to delete employee'
      })
  },
})

export const { selectEmployee, clearEmployeeDetail } = employeesSlice.actions
export default employeesSlice.reducer
