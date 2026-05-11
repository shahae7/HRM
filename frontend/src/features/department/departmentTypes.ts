export type DepartmentListItem = {
  id: number
  name: string
  created_by: number
  updated_by: number
  member_count: number
}

export type DepartmentListResponse = {
  total: number
  total_count: number
  limit: number
  offset: number
  data: DepartmentListItem[]
}

export type DepartmentDetail = DepartmentListItem & {
  members: Array<{
    id: number
    name: string
    designation: string
    stack: string
  }>
}

export type DepartmentCreatePayload = {
  name: string
}

export type DepartmentState = {
  list: DepartmentListItem[]
  listStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  listError: string | null
  selectedId: number | null
  detail: DepartmentDetail | null
  detailStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  detailError: string | null
  mutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  mutationError: string | null
}
