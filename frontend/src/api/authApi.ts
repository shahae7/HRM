import axios, { AxiosError } from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'
import { API_BASE_URL, ACCESS_TOKEN_KEY } from '@/constant/api.constant'
import { localStorageTokenGet, localStorageTokenRemove, localStorageTokenSet } from '@/utils/storageToken'

const authApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

let refreshTokenPromise: Promise<string> | null = null

const refreshAccessToken = async () => {
  const token = localStorageTokenGet(ACCESS_TOKEN_KEY)
  if (!token || typeof token !== 'string') {
    throw new Error('No access token found for refresh')
  }

  const response = await axios.post(
    `${API_BASE_URL}/auth/refresh`,
    { access_token: token },
    { withCredentials: true }
  )

  const newToken = response.data?.access_token as string
  if (!newToken) {
    throw new Error('Refresh did not return access token')
  }

  localStorageTokenSet(ACCESS_TOKEN_KEY, newToken)
  return newToken
}

authApi.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorageTokenGet(ACCESS_TOKEN_KEY)
    if (token && typeof token === 'string') {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

authApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true

      try {
        if (!refreshTokenPromise) {
          refreshTokenPromise = refreshAccessToken()
        }

        const newToken = await refreshTokenPromise
        refreshTokenPromise = null

        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return authApi(originalRequest)
      } catch (refreshError) {
        refreshTokenPromise = null
        localStorageTokenRemove(ACCESS_TOKEN_KEY)
        window.location.href = '/signin'
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  }
)

export default authApi

