import authApi from '@/api/authApi'

export type AttendanceLocationPayload = {
  latitude: number
  longitude: number
  address_line1: string
  address_line2: string
}

export type AttendanceGeoPayload = {
  location: AttendanceLocationPayload
}

type ErrorShape = {
  response?: { status?: number }
}

const postWithTrailingSlashFallback = async <T extends object>(
  urlNoSlash: string,
  urlWithSlash: string,
  payload: T,
) => {
  try {
    return await authApi.post(urlNoSlash, payload)
  } catch (e) {
    const err = e as ErrorShape
    if (err?.response?.status === 404) {
      return authApi.post(urlWithSlash, payload)
    }
    throw e
  }
}

export const checkIn = async (payload: AttendanceGeoPayload) => {
  return postWithTrailingSlashFallback('/attendance/check-in', '/attendance/check-in/', payload)
}

export const checkOut = async (payload: AttendanceGeoPayload) => {
  return postWithTrailingSlashFallback('/attendance/check-out', '/attendance/check-out/', payload)
}

