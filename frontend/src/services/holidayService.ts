import authApi from '@/api/authApi'
import type {
  HolidayCreatePayload,
  HolidayDetail,
  HolidayListQuery,
  HolidayListResponse,
} from '@/features/holiday/holidayType'

type HolidayApiRow = {
  id: number
  title?: string
  name?: string
  holiday_name?: string
  date?: string
  holiday_date?: string
  created_by?: number
}

function normalizeRow(row: HolidayApiRow): HolidayDetail {
  const title = row.title ?? row.name ?? row.holiday_name ?? ''
  const raw = row.date ?? row.holiday_date ?? ''
  const date = typeof raw === 'string' ? raw.slice(0, 10) : ''
  return {
    id: row.id,
    title,
    date,
    created_by: row.created_by,
  }
}

function extractRows(raw: unknown): HolidayDetail[] {
  if (Array.isArray(raw)) {
    return (raw as HolidayApiRow[]).map(normalizeRow)
  }
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>
    for (const key of ['data', 'results', 'items', 'records', 'holidays']) {
      const v = o[key]
      if (Array.isArray(v)) {
        return (v as HolidayApiRow[]).map(normalizeRow)
      }
    }
  }
  return []
}

function normalizeListResponse(raw: unknown, params: HolidayListQuery): HolidayListResponse {
  const data = extractRows(raw)
  let total = data.length
  let total_count = data.length
  let limit = params.limit
  let offset = params.offset

  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const o = raw as Record<string, unknown>
    if (typeof o.total === 'number') total = o.total
    if (typeof o.total_count === 'number') total_count = o.total_count
    else if (typeof o.count === 'number') total_count = o.count
    if (typeof o.limit === 'number') limit = o.limit
    if (typeof o.offset === 'number') offset = o.offset
  }

  return { total, total_count, limit, offset, data }
}

export const fetchHolidays = async (params: HolidayListQuery) => {
  const response = await authApi.get<unknown>('/holidays/', {
    params: {
      month: params.month,
      year: params.year,
      limit: params.limit,
      offset: params.offset,
    },
  })
  return normalizeListResponse(response.data, params)
}

export const createHoliday = async (payload: HolidayCreatePayload) => {
  const response = await authApi.post<HolidayApiRow>('/holidays/', {
    title: payload.title.trim(),
    date: payload.date,
  })
  return normalizeRow(response.data)
}
