export type StackListItem = {
  id: number
  name: string
  created_by: number
  updated_by?: number
  member_count: number
}

export type StackListResponse = {
  total: number
  total_count: number
  limit: number
  offset: number
  data: StackListItem[]
}

export type StackDetail = StackListItem & {
  members: Array<{
    id: number
    name: string
    designation: string
    department: string
  }>
}

export type StackCreatePayload = {
  name: string
}

export type StackState = {
  list: StackListItem[]
  listStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  listError: string | null
  selectedId: number | null
  detail: StackDetail | null
  detailStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  detailError: string | null
  mutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
  mutationError: string | null
}
