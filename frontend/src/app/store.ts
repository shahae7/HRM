import { configureStore } from '@reduxjs/toolkit'
import authReducer from '@/features/auth/authSlice'
import employeesReducer from '@/features/employees/employeesSlice'
import departmentReducer from '@/features/department/departmentSlice'
import stackReducer from '@/features/stack/stackSlice'
import attendanceSummaryReducer from '@/features/attendencesummary/attendencesummarySlice'
import holidayReducer from '@/features/holiday/holidaySlice'
import leaveReducer from '@/features/leave/leaveSlice'
import dashboardReducer from '@/features/dashboard/dashboardSlice'
import usersReducer from '@/features/users/usersSlice'
import workFromHomeReducer from '@/features/workfromhome/workfromhomeSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    employees: employeesReducer,
    department: departmentReducer,
    stack: stackReducer,
    attendanceSummary: attendanceSummaryReducer,
    holiday: holidayReducer,
    leave: leaveReducer,
    dashboard: dashboardReducer,
    users: usersReducer,
    workfromhome: workFromHomeReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
