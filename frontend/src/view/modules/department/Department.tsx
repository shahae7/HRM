import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import SharedSidebar from '@/shared/SharedSidebar'
import {
  clearDepartmentDetail,
  createDepartmentRecord,
  deleteDepartmentRecord,
  loadDepartmentDetail,
  loadDepartments,
  selectDepartment,
  updateDepartmentRecord,
} from '@/features/department/departmentSlice'

const Department = () => {
  const dispatch = useAppDispatch()
  const { list, listStatus, listError, selectedId, detail, detailStatus, mutationStatus, mutationError } =
    useAppSelector((state) => state.department)
  const role = useAppSelector((state) => state.auth.user?.role ?? null)

  const [showCreate, setShowCreate] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [name, setName] = useState('')
  const [editName, setEditName] = useState('')

  useEffect(() => {
    dispatch(loadDepartments())
  }, [dispatch])

  useEffect(() => {
    if (selectedId) {
      dispatch(loadDepartmentDetail(selectedId))
    }
  }, [dispatch, selectedId])

  useEffect(() => {
    if (!detail) return
    setEditName(detail.name || '')
    setShowEdit(false)
  }, [detail])

  const totalDepartments = useMemo(() => list.length, [list.length])

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await dispatch(createDepartmentRecord({ name })).unwrap()
      setName('')
      setShowCreate(false)
      dispatch(loadDepartments())
      toast.success('Department created')
    } catch {
      toast.error('Failed to create department')
    }
  }

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedId) return
    try {
      await dispatch(updateDepartmentRecord({ deptId: selectedId, payload: { name: editName } })).unwrap()
      dispatch(loadDepartmentDetail(selectedId))
      setShowEdit(false)
      toast.success('Department updated')
    } catch {
      toast.error('Failed to update department')
    }
  }

  const handleDelete = async () => {
    if (!selectedId) return
    const ok = window.confirm('Are you sure you want to delete this department?')
    if (!ok) return
    try {
      await dispatch(deleteDepartmentRecord(selectedId)).unwrap()
      dispatch(clearDepartmentDetail())
      dispatch(loadDepartments())
      toast.success('Department deleted')
    } catch {
      toast.error('Failed to delete department')
    }
  }

  return (
    <div className="grid h-[calc(100vh-72px-32px)] gap-6 overflow-hidden lg:grid-cols-[300px_1fr]">
      <SharedSidebar
        title="Departments"
        subtitle={`${totalDepartments} total`}
        actionLabel={showCreate ? 'Close' : 'Add'}
        onAction={() => setShowCreate((prev) => !prev)}
        childrenCreate={
          showCreate && (
            <form className="mt-4 space-y-2" onSubmit={handleCreate}>
              <input
                className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                placeholder="Department name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <button
                className="w-full rounded-lg bg-white px-3 py-2 text-xs font-semibold text-blue-950 transition hover:bg-blue-100"
                type="submit"
                disabled={mutationStatus === 'loading'}
              >
                {mutationStatus === 'loading' ? 'Saving...' : 'Create'}
              </button>
              {mutationError && <p className="text-xs text-red-300">{mutationError}</p>}
            </form>
          )
        }
        childrenList={
          <>
            {listStatus === 'loading' && <p>Loading departments...</p>}
            {listError && <p className="text-red-300">{listError}</p>}
            {listStatus === 'succeeded' &&
              list.map((dept) => (
                <button
                  key={dept.id}
                  onClick={() => dispatch(selectDepartment(dept.id))}
                  className={`w-full rounded-xl border border-blue-900 px-3 py-2 text-left transition hover:bg-blue-900/50 ${
                    selectedId === dept.id ? 'bg-blue-900/70 text-white' : ''
                  }`}
                  type="button"
                >
                  <p className="font-semibold text-white">{dept.name}</p>
                  <p className="text-xs text-blue-300">{dept.member_count} members</p>
                </button>
              ))}
          </>
        }
      />

      <section className="h-full overflow-y-auto rounded-2xl bg-white text-blue-950 ring-1 ring-blue-100 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Department Details</h1>
            <p className="text-sm text-blue-600">Select a department to view members.</p>
          </div>
          {detail && (
            <div className="flex items-center gap-2">
              {role === 'ADMIN' && (
                <button
                  onClick={handleDelete}
                  className="rounded-full border border-red-200 px-3 py-1 text-xs text-red-600 transition hover:bg-red-50"
                  type="button"
                >
                  Delete
                </button>
              )}
              {role === 'ADMIN' && (
                <button
                  onClick={() => setShowEdit((prev) => !prev)}
                  className="rounded-full border border-blue-200 px-3 py-1 text-xs text-blue-700 transition hover:bg-blue-50"
                  type="button"
                >
                  {showEdit ? 'Close edit' : 'Edit'}
                </button>
              )}
            </div>
          )}
        </div>

        {detailStatus === 'loading' && <p className="mt-6 text-blue-600">Loading details...</p>}
        {detail && detailStatus === 'succeeded' && (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-blue-100 px-4 py-3">
              <p className="text-xs text-blue-500">Department Name</p>
              {showEdit ? (
                <input
                  className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              ) : (
                <p className="font-semibold text-blue-950">{detail.name}</p>
              )}
            </div>

            <div className="rounded-2xl border border-blue-100 p-5">
              <h2 className="text-lg font-semibold">Members</h2>
              <div className="mt-4 space-y-3 text-sm text-blue-700">
                {detail.members?.length ? (
                  detail.members.map((member) => (
                    <div key={member.id} className="rounded-xl border border-blue-100 px-4 py-3">
                      <p className="font-semibold text-blue-950">{member.name}</p>
                      <p className="text-xs text-blue-500">{member.designation}</p>
                      <p className="text-xs text-blue-500">Stack: {member.stack}</p>
                    </div>
                  ))
                ) : (
                  <span className="text-sm text-blue-600">No data</span>
                )}
              </div>
            </div>
          </div>
        )}

        {detail && showEdit && (
          <form className="mt-6 flex items-center gap-3" onSubmit={handleUpdate}>
            <button
              className="rounded-full bg-blue-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-900"
              type="submit"
              disabled={mutationStatus === 'loading'}
            >
              {mutationStatus === 'loading' ? 'Saving...' : 'Save changes'}
            </button>
            {mutationError && <p className="text-xs text-red-600">{mutationError}</p>}
          </form>
        )}
      </section>
    </div>
  )
}

export default Department
