import authApi from '@/api/authApi'
import type { UserProfileDetail } from '@/features/users/usersType'

export const fetchUserById = async (userId: number) => {
  const response = await authApi.get<UserProfileDetail>(`/users/${userId}`)
  return response.data
}
