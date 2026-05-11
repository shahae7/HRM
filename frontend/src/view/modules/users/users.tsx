import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { loadUserProfile } from '@/features/users/usersSlice'

const Users = () => {
  const dispatch = useAppDispatch()
  const authUser = useAppSelector((state) => state.auth.user)
  const { profile, status, error } = useAppSelector((state) => state.users)

  const userId = authUser?.id

  useEffect(() => {
    if (userId != null) {
      dispatch(loadUserProfile(userId))
    }
  }, [dispatch, userId])

  const safe = (v?: string | number | null) => {
    if (v === null || v === undefined) return '—'
    if (typeof v === 'string' && v.trim() === '') return '—'
    return String(v)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Users</h1>
        {/* <p className="mt-2 text-sm text-blue-200">
          Loads the signed-in account via the users API.
        </p> */}
        {/* {userId != null && (
          <p className="mt-1 text-xs text-blue-300">GET /users/{userId}</p>
        )} */}
      </div>

      {userId == null && (
        <p className="rounded-2xl bg-blue-950 p-5 text-sm text-blue-200 ring-1 ring-blue-900/60">
          Signed-in user id is missing; cannot load profile.
        </p>
      )}

      {userId != null && status === 'loading' && (
        <p className="text-sm text-blue-200">Loading user…</p>
      )}

      {error && <p className="text-sm text-red-300">{error}</p>}

      {profile && status === 'succeeded' && (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            { label: 'User ID', value: safe(profile.id) },
            { label: 'First name', value: safe(profile.firstname) },
            { label: 'Last name', value: safe(profile.lastname) },
            { label: 'Email', value: safe(profile.email) },
            { label: 'Role', value: safe(profile.role) },
            { label: 'Employee ID', value: safe(profile.employee_id) },
          ].map((row) => (
            <div
              key={row.label}
              className="rounded-2xl bg-blue-950 p-5 text-white ring-1 ring-blue-900/60 shadow-xl"
            >
              <p className="text-xs uppercase tracking-[0.2em] text-blue-200">{row.label}</p>
              <p className="mt-2 text-lg font-semibold">{row.value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Users
