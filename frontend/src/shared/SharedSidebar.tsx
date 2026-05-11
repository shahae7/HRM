import type { ReactNode } from 'react'

type Props = {
  title: string
  subtitle?: string
  actionLabel?: string
  onAction?: () => void
  showAction?: boolean
  childrenCreate?: ReactNode
  childrenList: ReactNode
}

const SharedSidebar = ({
  title,
  subtitle,
  actionLabel,
  onAction,
  showAction = true,
  childrenCreate,
  childrenList,
}: Props) => {
  return (
    // <aside className="h-full rounded-2xl bg-blue-950 text-white ring-1 ring-blue-900/60 shadow-xl flex flex-col">
    <aside
      className="h-full min-h-0 rounded-2xl text-white ring-1 ring-blue-900/60 shadow-xl flex flex-col"
      style={{ background: 'linear-gradient(to bottom, #1E3A8A, #3B82F6)' }}
    >
      <div className="flex items-center justify-between p-5">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {subtitle && <p className="text-xs text-blue-200">{subtitle}</p>}
        </div>
        {showAction && actionLabel && (
          <button
            className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-blue-950 transition hover:bg-blue-100"
            onClick={onAction}
            type="button"
          >
            {actionLabel}
          </button>
        )}
      </div>

      <div className="flex-1 px-5 pb-5 overflow-hidden flex flex-col min-h-0">
        <div className="shrink-0">{childrenCreate}</div>
        <div className="mt-4 flex-1 overflow-y-auto space-y-2 text-sm text-blue-200 pr-2 min-h-0">
          {childrenList}
        </div>
      </div>
    </aside>
  )
}

export default SharedSidebar
