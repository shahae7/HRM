/** GET /users/{id} response — extend when API returns more fields. */
export type UserProfileDetail = {
  id: number
  firstname?: string
  lastname?: string
  email?: string
  role?: string
  employee_id?: number
}

export type UsersState = {
  profile: UserProfileDetail | null
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null
}
