export type EmployeeListItem = {
  id: number
  name: string
  email: string
  user_id: number
  designation: string
  department: string
  stack: string
  created_at: string
}

export type EmployeeListResponse = {
  total: number
  total_count: number
  limit: number
  offset: number
  data: EmployeeListItem[]
}

export type EmployeeCreatePayload = {
  first_name: string
  last_name: string
  email: string
  designation: string
  department_id: number
  stack_id: number
}

export type EmployeeDetail = {
  employee_id: number
  first_name: string
  last_name: string
  full_name: string
  email: string
  phone: string
  alternate_phone: string
  date_of_birth: string
  gender: string
  marital_status: string
  address: {
    current_address: string
    permanent_address: string
    city: string
    state: string
    country: string
    pincode: string
  }
  employment_details: {
    designation: string
    department: string
    employment_type: string
    date_of_joining: string
    work_location: string
    status: string
    stack: string[]
    reporting_manager: {
      manager_id: number
      manager_name: string
    }
  }
  professional_summary: string
  skills: string[]
  experience: Array<{
    company_name: string
    description: string
    designation: string
    end_date: string
    start_date: string
  }>
  projects: Array<{
    project_name: string
    role: string
    technologies: string[]
    description: string
  }>
  assets: Array<{
    asset_id: string
    asset_name: string
    asset_type: string
    assigned_date: string
    status: string
  }>
  emergency_contact: {
    name: string
    relationship: string
    phone: string
  }
  education: Array<{
    degree: string
    institution: string
    year_of_passing: number
    percentage: number
  }>
  system_info: {
    created_at: string
    updated_at: string
  }
}

export type EmployeesState = {
  list: EmployeeListItem[]
  listStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  listError: string | null
  selectedId: number | null
  detail: EmployeeDetail | null
  detailStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  detailError: string | null
  mutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  mutationError: string | null
}
