import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import SharedSidebar from '@/shared/SharedSidebar'
import EmployeeCalendar from '@/components/calendar/EmployeeCalendar'
import {
  clearEmployeeDetail,
  createEmployeeRecord,
  deleteEmployeeRecord,
  loadEmployeeDetail,
  loadEmployees,
  selectEmployee,
  updateEmployeeRecord,
} from '@/features/employees/employeesSlice'

const Employees = () => {
  const dispatch = useAppDispatch()
  const { list, listStatus, listError, selectedId, detail, detailStatus, mutationStatus, mutationError } =
    useAppSelector((state) => state.employees)
  const authUser = useAppSelector((state) => state.auth.user)
  const role = authUser?.role ?? null
  const [calendarEmployeeId, setCalendarEmployeeId] = useState<number | null>(null)
  const [showCalendarOnly, setShowCalendarOnly] = useState(false)

  const [showCreate, setShowCreate] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [formState, setFormState] = useState({
    first_name: '',
    last_name: '',
    email: '',
    designation: '',
    department_id: '',
    stack_id: '',
  })

  const [editState, setEditState] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    alternate_phone: '',
    date_of_birth: '',
    gender: '',
    marital_status: '',
    current_address: '',
    permanent_address: '',
    city: '',
    state: '',
    country: '',
    pincode: '',
    designation: '',
    department: '',
    employment_type: '',
    date_of_joining: '',
    work_location: '',
    status: '',
    stackText: '',
    manager_name: '',
    emergency_name: '',
    emergency_relationship: '',
    emergency_phone: '',
    education_degree: '',
    education_institution: '',
    education_year_of_passing: '',
    education_percentage: '',
  })

  const toEditValue = (value?: string | number | null) => {
    if (value === null || value === undefined) return ''
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed.length === 0) return ''
      if (trimmed.toLowerCase() === 'string') return ''
      return trimmed
    }
    return String(value)
  }

  useEffect(() => {
    dispatch(loadEmployees())
  }, [dispatch])

  useEffect(() => {
    if (selectedId) {
      dispatch(loadEmployeeDetail(selectedId))
    }
  }, [dispatch, selectedId])

  useEffect(() => {
    if (!detail) return
    setEditState({
      first_name: toEditValue(detail.first_name),
      last_name: toEditValue(detail.last_name),
      email: toEditValue(detail.email),
      phone: toEditValue(detail.phone),
      alternate_phone: toEditValue(detail.alternate_phone),
      date_of_birth: toEditValue(detail.date_of_birth),
      gender: toEditValue(detail.gender),
      marital_status: toEditValue(detail.marital_status),
      current_address: toEditValue(detail.address?.current_address),
      permanent_address: toEditValue(detail.address?.permanent_address),
      city: toEditValue(detail.address?.city),
      state: toEditValue(detail.address?.state),
      country: toEditValue(detail.address?.country),
      pincode: toEditValue(detail.address?.pincode),
      designation: toEditValue(detail.employment_details?.designation),
      department: toEditValue(detail.employment_details?.department),
      employment_type: toEditValue(detail.employment_details?.employment_type),
      date_of_joining: toEditValue(detail.employment_details?.date_of_joining),
      work_location: toEditValue(detail.employment_details?.work_location),
      status: toEditValue(detail.employment_details?.status),
      stackText: toEditValue(detail.employment_details?.stack?.join(', ')),
      manager_name: toEditValue(detail.employment_details?.reporting_manager?.manager_name),
      emergency_name: toEditValue(detail.emergency_contact?.name),
      emergency_relationship: toEditValue(detail.emergency_contact?.relationship),
      emergency_phone: toEditValue(detail.emergency_contact?.phone),
      education_degree: toEditValue(detail.education?.[0]?.degree),
      education_institution: toEditValue(detail.education?.[0]?.institution),
      education_year_of_passing: toEditValue(detail.education?.[0]?.year_of_passing),
      education_percentage: toEditValue(detail.education?.[0]?.percentage),
    })
    setShowEdit(false)
  }, [detail])

  const handleSelect = (id: number) => {
    dispatch(selectEmployee(id))
    setShowCalendarOnly(false)
  }

  const totalEmployees = useMemo(() => list.length, [list.length])

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await dispatch(
        createEmployeeRecord({
          first_name: formState.first_name,
          last_name: formState.last_name,
          email: formState.email,
          designation: formState.designation,
          department_id: Number(formState.department_id || 0),
          stack_id: Number(formState.stack_id || 0),
        })
      ).unwrap()
      setFormState({
        first_name: '',
        last_name: '',
        email: '',
        designation: '',
        department_id: '',
        stack_id: '',
      })
      setShowCreate(false)
      dispatch(loadEmployees())
      toast.success('Employee created')
    } catch {
      toast.error('Failed to create employee')
    }
  }

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedId) return
    try {
      await dispatch(
        updateEmployeeRecord({
          empId: selectedId,
          payload: {
            first_name: editState.first_name,
            last_name: editState.last_name,
            email: editState.email,
            phone: editState.phone,
            alternate_phone: editState.alternate_phone,
            date_of_birth: editState.date_of_birth,
            gender: editState.gender,
            marital_status: editState.marital_status,
            address: {
              current_address: editState.current_address,
              permanent_address: editState.permanent_address,
              city: editState.city,
              state: editState.state,
              country: editState.country,
              pincode: editState.pincode,
            },
            employment_details: {
              ...(detail?.employment_details ?? {
                designation: '',
                department: '',
                employment_type: '',
                date_of_joining: '',
                work_location: '',
                status: '',
                stack: [],
                reporting_manager: { manager_id: 0, manager_name: '' },
              }),
              designation: editState.designation,
              department: editState.department,
              employment_type: editState.employment_type,
              date_of_joining: editState.date_of_joining,
              work_location: editState.work_location,
              status: editState.status,
              stack: editState.stackText
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean),
              reporting_manager: {
                ...(detail?.employment_details?.reporting_manager ?? { manager_id: 0, manager_name: '' }),
                manager_name: editState.manager_name,
              },
            },
            emergency_contact: {
              name: editState.emergency_name,
              relationship: editState.emergency_relationship,
              phone: editState.emergency_phone,
            },
            education: [
              {
                degree: editState.education_degree,
                institution: editState.education_institution,
                year_of_passing: Number(editState.education_year_of_passing || 0),
                percentage: Number(editState.education_percentage || 0),
              },
            ],
          },
        })
      ).unwrap()
      dispatch(loadEmployeeDetail(selectedId))
      setShowEdit(false)
      toast.success('Employee updated')
    } catch {
      toast.error('Failed to update employee')
    }
  }

  const handleDelete = async () => {
    if (!selectedId) return
    const ok = window.confirm('Are you sure you want to delete this employee?')
    if (!ok) return
    try {
      await dispatch(deleteEmployeeRecord(selectedId)).unwrap()
      dispatch(clearEmployeeDetail())
      dispatch(loadEmployees())
      toast.success('Employee deleted')
    } catch {
      toast.error('Failed to delete employee')
    }
  }

  const safeText = (value?: string | number | null) => {
    if (value === null || value === undefined) return 'No data'
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed.length === 0) return 'No data'
      if (trimmed.toLowerCase() === 'string') return 'No data'
    }
    return String(value)
  }

  const safeList = (value?: string[] | null) => {
    if (!value || value.length === 0) return 'No data'
    return value.join(', ')
  }

  const address = detail?.address ?? {
    current_address: '',
    permanent_address: '',
    city: '',
    state: '',
    country: '',
    pincode: '',
  }

  const employment = detail?.employment_details ?? {
    designation: '',
    department: '',
    employment_type: '',
    date_of_joining: '',
    work_location: '',
    status: '',
    stack: [],
    reporting_manager: { manager_id: 0, manager_name: '' },
  }

  const emergency = detail?.emergency_contact ?? {
    name: '',
    relationship: '',
    phone: '',
  }

  const systemInfo = detail?.system_info ?? {
    created_at: '',
    updated_at: '',
  }

  const showSidebar = role === 'ADMIN'

  return (
    <div
      className={`grid h-[calc(100vh-72px-32px)] gap-6 overflow-hidden ${
        showSidebar ? 'lg:grid-cols-[300px_1fr]' : 'lg:grid-cols-1'
      }`}
    >
      {showSidebar && (
        <SharedSidebar
          title="Employees"
          subtitle={`${totalEmployees} active`}
          actionLabel={showCreate ? 'Close' : 'Add'}
          onAction={() => setShowCreate((prev) => !prev)}
          childrenCreate={
            showCreate && (
              <form className="mt-4 space-y-2" onSubmit={handleCreate}>
                <input
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                  placeholder="First name"
                  value={formState.first_name}
                  onChange={(e) => setFormState((prev) => ({ ...prev, first_name: e.target.value }))}
                  required
                />
                <input
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                  placeholder="Last name"
                  value={formState.last_name}
                  onChange={(e) => setFormState((prev) => ({ ...prev, last_name: e.target.value }))}
                  required
                />
                <input
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                  placeholder="Email"
                  type="email"
                  value={formState.email}
                  onChange={(e) => setFormState((prev) => ({ ...prev, email: e.target.value }))}
                  required
                />
                <input
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                  placeholder="Designation"
                  value={formState.designation}
                  onChange={(e) => setFormState((prev) => ({ ...prev, designation: e.target.value }))}
                  required
                />
                <input
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                  placeholder="Department ID"
                  value={formState.department_id}
                  onChange={(e) => setFormState((prev) => ({ ...prev, department_id: e.target.value }))}
                />
                <input
                  className="w-full rounded-lg border border-blue-900 bg-blue-950/60 px-3 py-2 text-xs text-white placeholder:text-blue-400"
                  placeholder="Stack ID"
                  value={formState.stack_id}
                  onChange={(e) => setFormState((prev) => ({ ...prev, stack_id: e.target.value }))}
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
              {listStatus === 'loading' && <p>Loading employees...</p>}
              {listError && <p className="text-red-300">{listError}</p>}
              {listStatus === 'succeeded' &&
                list.map((employee) => (
                  <div
                    key={employee.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border border-blue-900 px-3 py-2 text-left transition hover:bg-blue-900/50 ${
                      selectedId === employee.id ? 'bg-blue-900/70 text-white' : ''
                    }`}
                  >
                    <button
                      onClick={() => handleSelect(employee.id)}
                      className="flex-1 text-left"
                      type="button"
                    >
                      <p className="font-semibold text-white">{employee.name}</p>
                      <p className="text-xs text-blue-300">{employee.designation}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarEmployeeId(employee.id)
                        handleSelect(employee.id)
                        setShowCalendarOnly(true)
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-blue-800/70 text-blue-100 transition hover:bg-blue-900/60"
                      aria-label="Open calendar"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                      >
                        <rect x="3" y="4" width="18" height="18" rx="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </button>
                  </div>
                ))}
            </>
          }
        />
      )}

      <section className="h-full overflow-y-auto rounded-2xl bg-white text-blue-950 ring-1 ring-blue-100 p-6 pb-20 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Employee Details</h1>
            <p className="text-sm text-blue-600">Select an employee to view profile.</p>
          </div>
          {detail && (
            <div className="flex items-center gap-2">
              {role === 'EMPLOYEE' && (
                <button
                  type="button"
                  onClick={() => {
                    const empId = authUser?.employee_id ?? null
                    if (!empId) return
                    setCalendarEmployeeId(empId)
                    setShowCalendarOnly((prev) => !prev)
                  }}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border border-blue-200 text-blue-700 transition hover:bg-blue-50 ${
                    showCalendarOnly ? 'bg-blue-50' : ''
                  }`}
                  aria-label="Toggle calendar"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                  >
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </button>
              )}
              {safeText(employment.status) !== 'No data' && (
                <span className="rounded-full border border-blue-200 px-3 py-1 text-xs text-blue-700">
                  {safeText(employment.status)}
                </span>
              )}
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

        {!showCalendarOnly && detailStatus === 'loading' && (
          <p className="mt-6 text-blue-600">Loading details...</p>
        )}

        {showCalendarOnly && calendarEmployeeId && (
          <div className="mt-6">
            <EmployeeCalendar employeeId={calendarEmployeeId} title="Attendance Calendar" />
          </div>
        )}

        {!showCalendarOnly && detail && detailStatus === 'succeeded' && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Employee ID</p>
                <p className="font-semibold text-blue-950">{safeText(detail.employee_id)}</p>
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">First Name</p>
                {showEdit ? (
                  <input
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    placeholder="No data"
                    value={editState.first_name}
                    onChange={(e) => setEditState((prev) => ({ ...prev, first_name: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(detail.first_name)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Last Name</p>
                {showEdit ? (
                  <input
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    placeholder="No data"
                    value={editState.last_name}
                    onChange={(e) => setEditState((prev) => ({ ...prev, last_name: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(detail.last_name)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Email</p>
                {showEdit ? (
                  <input
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    placeholder="No data"
                    value={editState.email}
                    onChange={(e) => setEditState((prev) => ({ ...prev, email: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(detail.email)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Phone</p>
                {showEdit ? (
                  <input
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    placeholder="No data"
                    value={editState.phone}
                    onChange={(e) => setEditState((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(detail.phone)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Alternate Phone</p>
                {showEdit ? (
                  <input
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    placeholder="No data"
                    value={editState.alternate_phone}
                    onChange={(e) => setEditState((prev) => ({ ...prev, alternate_phone: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(detail.alternate_phone)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Date of Birth</p>
                {showEdit ? (
                  <input
                    type="date"
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    value={editState.date_of_birth}
                    onChange={(e) => setEditState((prev) => ({ ...prev, date_of_birth: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(detail.date_of_birth)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Gender</p>
                {showEdit ? (
                  <input
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    placeholder="No data"
                    value={editState.gender}
                    onChange={(e) => setEditState((prev) => ({ ...prev, gender: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(detail.gender)}</p>
                )}
              </div>
              <div className="rounded-xl border border-blue-100 px-4 py-3">
                <p className="text-xs text-blue-500">Marital Status</p>
                {showEdit ? (
                  <input
                    className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                    placeholder="No data"
                    value={editState.marital_status}
                    onChange={(e) => setEditState((prev) => ({ ...prev, marital_status: e.target.value }))}
                  />
                ) : (
                  <p className="font-semibold text-blue-950">{safeText(detail.marital_status)}</p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 p-5">
              <h2 className="text-lg font-semibold">Address</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2 text-sm text-blue-700">
                <div>
                  <p className="text-xs text-blue-500">Current Address</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.current_address}
                      onChange={(e) => setEditState((prev) => ({ ...prev, current_address: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(address.current_address)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Permanent Address</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.permanent_address}
                      onChange={(e) => setEditState((prev) => ({ ...prev, permanent_address: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(address.permanent_address)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">City</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.city}
                      onChange={(e) => setEditState((prev) => ({ ...prev, city: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(address.city)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">State</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.state}
                      onChange={(e) => setEditState((prev) => ({ ...prev, state: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(address.state)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Country</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.country}
                      onChange={(e) => setEditState((prev) => ({ ...prev, country: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(address.country)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Pincode</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.pincode}
                      onChange={(e) => setEditState((prev) => ({ ...prev, pincode: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(address.pincode)}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 p-5">
              <h2 className="text-lg font-semibold">Employment Details</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2 text-sm text-blue-700">
                <div>
                  <p className="text-xs text-blue-500">Designation</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.designation}
                      onChange={(e) => setEditState((prev) => ({ ...prev, designation: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(employment.designation)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Department</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.department}
                      onChange={(e) => setEditState((prev) => ({ ...prev, department: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(employment.department)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Employment Type</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.employment_type}
                      onChange={(e) => setEditState((prev) => ({ ...prev, employment_type: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(employment.employment_type)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Date of Joining</p>
                  {showEdit ? (
                    <input
                      type="date"
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      value={editState.date_of_joining}
                      onChange={(e) => setEditState((prev) => ({ ...prev, date_of_joining: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(employment.date_of_joining)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Work Location</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.work_location}
                      onChange={(e) => setEditState((prev) => ({ ...prev, work_location: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(employment.work_location)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Status</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.status}
                      onChange={(e) => setEditState((prev) => ({ ...prev, status: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(employment.status)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Stack</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.stackText}
                      onChange={(e) => setEditState((prev) => ({ ...prev, stackText: e.target.value }))}
                    />
                  ) : (
                    <p>{safeList(employment.stack)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Reporting Manager</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.manager_name}
                      onChange={(e) => setEditState((prev) => ({ ...prev, manager_name: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(employment.reporting_manager?.manager_name)}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Removed: Professional Summary, Skills, Experience, Projects, Assets */}

            <div className="rounded-2xl border border-blue-100 p-5">
              <h2 className="text-lg font-semibold">Emergency Contact</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2 text-sm text-blue-700">
                <div>
                  <p className="text-xs text-blue-500">Name</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.emergency_name}
                      onChange={(e) => setEditState((prev) => ({ ...prev, emergency_name: e.target.value }))}
                    />
                  ) : (
                    <p className="font-semibold text-blue-950">{safeText(emergency.name)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Relationship</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.emergency_relationship}
                      onChange={(e) => setEditState((prev) => ({ ...prev, emergency_relationship: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(emergency.relationship)}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Phone</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.emergency_phone}
                      onChange={(e) => setEditState((prev) => ({ ...prev, emergency_phone: e.target.value }))}
                    />
                  ) : (
                    <p>{safeText(emergency.phone)}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 p-5">
              <h2 className="text-lg font-semibold">Education</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2 text-sm text-blue-700">
                <div>
                  <p className="text-xs text-blue-500">Degree</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.education_degree}
                      onChange={(e) => setEditState((prev) => ({ ...prev, education_degree: e.target.value }))}
                    />
                  ) : (
                    <p className="font-semibold text-blue-950">
                      {detail.education?.[0] ? safeText(detail.education?.[0]?.degree) : 'No data'}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Institution</p>
                  {showEdit ? (
                    <input
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.education_institution}
                      onChange={(e) => setEditState((prev) => ({ ...prev, education_institution: e.target.value }))}
                    />
                  ) : (
                    <p>{detail.education?.[0] ? safeText(detail.education?.[0]?.institution) : 'No data'}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Year of Passing</p>
                  {showEdit ? (
                    <input
                      type="number"
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.education_year_of_passing}
                      onChange={(e) =>
                        setEditState((prev) => ({ ...prev, education_year_of_passing: e.target.value }))
                      }
                    />
                  ) : (
                    <p>{detail.education?.[0] ? safeText(detail.education?.[0]?.year_of_passing) : 'No data'}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-blue-500">Percentage</p>
                  {showEdit ? (
                    <input
                      type="number"
                      className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-950"
                      placeholder="No data"
                      value={editState.education_percentage}
                      onChange={(e) => setEditState((prev) => ({ ...prev, education_percentage: e.target.value }))}
                    />
                  ) : (
                    <p>{detail.education?.[0] ? safeText(detail.education?.[0]?.percentage) : 'No data'}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 p-5">
              <h2 className="text-lg font-semibold">System Info</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2 text-sm text-blue-700">
                <div>
                  <p className="text-xs text-blue-500">Created At</p>
                  <p>{safeText(systemInfo.created_at)}</p>
                </div>
                <div>
                  <p className="text-xs text-blue-500">Updated At</p>
                  <p>{safeText(systemInfo.updated_at)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {!showCalendarOnly && detail && showEdit && (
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

export default Employees
