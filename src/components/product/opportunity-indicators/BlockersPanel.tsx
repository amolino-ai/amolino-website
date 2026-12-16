import type { BlockerItem } from '@/lib/demo-data/app-types.generated'
import { formatDate } from '@/lib/demo-data/format'

/** The Blockers drawer (BlockersDrawerContent.tsx): each blocker, when it was found and its impact. */
export function BlockersPanel({ blockers }: { blockers: BlockerItem[] }) {
  return (
    <ul className="flex flex-col gap-4 p-4">
      {blockers.map((blocker, index) => (
        <li
          key={`${blocker.description}-${blocker.discovered_date}-${index}`}
          className="rounded-[10px] border border-neutral-200 p-5"
        >
          <div className="mb-2 flex items-center justify-between gap-1.5">
            {/* The app cuts long titles to one line; the full text shows on hover. */}
            <p className="flex-1 truncate text-base font-semibold text-neutral-900" title={blocker.description}>
              {blocker.description}
            </p>
            <span className="shrink-0 text-xs text-neutral-600">
              {formatDate(blocker.discovered_date, 'shortMonthDay')}
            </span>
          </div>
          <p className="text-sm text-neutral-600">{blocker.impact}</p>
        </li>
      ))}
    </ul>
  )
}
