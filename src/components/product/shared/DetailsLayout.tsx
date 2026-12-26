'use client'

import { ChevronLeftIcon, XMarkIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import type { ComponentType, ReactNode, RefObject, SVGProps } from 'react'

/**
 * A part of an opportunity page with the details it opens, as our widgets draw it. The app opens details in a
 * drawer over the page; here they open inside the card: next to the list when the card is wide enough, or in its
 * place (with a breadcrumb back, like the app's phone drawer) when not.
 */

/** The details shown next to (or instead of) the list, or null when none are open. */
export interface OpenDetails {
  title: string
  /** Shown in the breadcrumb instead of the title, for titles too long for it. */
  breadcrumb?: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  content: ReactNode
}

interface DetailsLayoutProps {
  /** The part of the page itself, e.g. the Indicators rows. */
  list: ReactNode
  details: OpenDetails | null
  /** Shown in the details area on wide cards when nothing is open. */
  emptyText: string
  /** Where the breadcrumb goes back to on narrow cards, e.g. the deal's name. */
  backLabel: string
  closeLabel: string
  onClose: () => void
  titleId: string
  /** The details title, which takes focus when details open, so focus moves with them on narrow cards. */
  titleRef: RefObject<HTMLHeadingElement | null>
  /** The list column's width on wide cards, as a Tailwind grid template. */
  columnsClass?: string
}

const DEFAULT_COLUMNS = '@2xl:grid-cols-[16rem_minmax(0,1fr)]'

export function DetailsLayout({
  list,
  details,
  emptyText,
  backLabel,
  closeLabel,
  onClose,
  titleId,
  titleRef,
  columnsClass = DEFAULT_COLUMNS,
}: DetailsLayoutProps) {
  return (
    <div className={clsx('mt-3 grid grid-cols-1 gap-4', columnsClass)}>
      <div className={clsx(details && 'hidden @2xl:block')}>{list}</div>

      <section
        aria-labelledby={details ? titleId : undefined}
        className={clsx(
          'relative min-w-0 overflow-hidden rounded-xl bg-white ring-1 ring-neutral-950/5',
          !details && 'hidden @2xl:flex @2xl:items-center @2xl:justify-center @2xl:bg-neutral-50',
        )}
      >
        {details ? (
          <>
            <nav className="flex items-center gap-1 border-b border-neutral-100 px-4 py-2 text-xs @2xl:hidden">
              <button
                type="button"
                onClick={onClose}
                className="flex min-w-0 items-center gap-1 text-neutral-600 hover:text-neutral-900"
              >
                <ChevronLeftIcon aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{backLabel}</span>
              </button>
              <span aria-hidden="true" className="text-neutral-400">
                /
              </span>
              <span className="shrink-0 font-medium text-neutral-900">{details.breadcrumb ?? details.title}</span>
            </nav>
            <DetailsHeader
              details={details}
              titleId={titleId}
              titleRef={titleRef}
              closeLabel={closeLabel}
              onClose={onClose}
            />
            {details.content}
          </>
        ) : (
          <p className="px-6 py-10 text-center text-sm text-neutral-600">{emptyText}</p>
        )}
      </section>
    </div>
  )
}

/** The drawer's title bar (the app's DrawerTitle): icon, title and a close button. */
function DetailsHeader({
  details,
  titleId,
  titleRef,
  closeLabel,
  onClose,
}: {
  details: OpenDetails
  titleId: string
  titleRef: RefObject<HTMLHeadingElement | null>
  closeLabel: string
  onClose: () => void
}) {
  const Icon = details.icon
  return (
    <div className="flex items-center gap-2 border-b border-neutral-200 px-4 py-3">
      <Icon aria-hidden="true" className="size-5 text-neutral-600" />
      <h3
        id={titleId}
        ref={titleRef}
        tabIndex={-1}
        className="flex-1 text-lg font-medium text-neutral-900 outline-none"
      >
        {details.title}
      </h3>
      <button
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className="rounded-md p-1 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-primary-500"
      >
        <XMarkIcon aria-hidden="true" className="size-5" />
      </button>
    </div>
  )
}
