import { Link } from '@/components/Link'
import type { MEDDPICCFieldKey } from '@/lib/demo-data/app-types.generated'
import type { OpportunityPage } from '@/lib/demo-data/opportunity-page'
import type { SectionLink } from '@/lib/demo-data/opportunity-page-copy'
import {
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DocumentIcon,
  EllipsisVerticalIcon,
  EyeIcon,
} from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { MEDDPICC_LETTERS, MEDDPICC_NAMES, PAGE_LABELS, QUALIFICATION_STYLES } from './labels'

/** Building blocks the opportunity page wireframe's columns share (see columns.tsx). */

type HeroIcon = typeof DocumentIcon

/** One column of the Compass tab, drawn as its own card: its title, then its sections (CompassTab/CompassTab.tsx). */
export function ColumnCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg bg-white text-neutral-900 ring-1 ring-neutral-200">
      <p className="border-b border-neutral-200 px-4 py-2.5 text-base font-semibold">{title}</p>
      <div className="flex flex-col gap-5 p-4">{children}</div>
    </div>
  )
}

/**
 * A part of the page. When it has a help page, it is highlighted and ends with a link to that page, so readers
 * can see at a glance which parts they can learn more about.
 */
export function Block({ link, className, children }: { link?: SectionLink; className?: string; children: ReactNode }) {
  return (
    <div className={clsx(link && '-m-2 rounded-lg bg-primary-50/60 p-2 ring-1 ring-primary-200', className)}>
      {children}
      {link && (
        <Link
          href={link.href}
          className="mt-3 inline-flex items-center gap-1 rounded text-xs font-medium text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          {link.label}
          <ArrowRightIcon aria-hidden="true" className="size-3.5" />
        </Link>
      )}
    </div>
  )
}

/** A Details section's header: its name in capitals, a collapse arrow and a drag handle (Details/SortableSection). */
export function DetailsSection({ label, link, children }: { label: string; link?: SectionLink; children: ReactNode }) {
  return (
    <Block link={link}>
      <div className="flex items-center gap-2 text-neutral-600">
        <span className="text-xs font-semibold tracking-wide uppercase">{label}</span>
        <ChevronUpIcon aria-hidden="true" className="size-4" />
        <span aria-hidden="true" className="h-px flex-1 bg-neutral-200" />
        <EllipsisVerticalIcon aria-hidden="true" className="size-4 text-neutral-400" />
      </div>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </Block>
  )
}

export function Properties({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      {rows.map(([term, value]) => (
        <div key={term} className="flex justify-between gap-3">
          <dt className="shrink-0 text-neutral-600">{term}</dt>
          <dd className="min-w-0 text-right text-neutral-900">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Products({ products }: { products: string[] }) {
  const [first, ...rest] = products
  if (!first) return <>{PAGE_LABELS.empty}</>
  return (
    <span className="flex items-center justify-end gap-1">
      <span className="truncate">{first}</span>
      {rest.length > 0 && <span className="shrink-0 text-neutral-600">+{rest.length}</span>}
    </span>
  )
}

export function SourceCount({ icon: Icon, count }: { icon: HeroIcon; count: number }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-neutral-100 px-2 text-xs text-neutral-700">
      <Icon aria-hidden="true" className="size-3.5" />
      {count}
    </span>
  )
}

/** A Feed entry: its title, then text cut to a few lines with "Read more" (Feed/Summary, Health, Qualifications). */
export function FeedItem({ title, link, children }: { title: string; link?: SectionLink; children: ReactNode }) {
  return (
    <Block link={link}>
      <p className="text-sm text-neutral-600">{title}</p>
      <p className="mt-1.5 line-clamp-4 text-sm">{children}</p>
      <p className="mt-1 flex items-center justify-end gap-1 text-xs font-medium text-primary-700">
        {PAGE_LABELS.readMore}
        <ChevronDownIcon aria-hidden="true" className="size-3.5" />
      </p>
    </Block>
  )
}

/** A Feed or Playbook section header: icon, title, count and the link to see everything (SectionHeader). */
export function SectionTitle({
  icon: Icon,
  title,
  count,
  action,
}: {
  icon?: HeroIcon
  title: string
  count?: number
  action?: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
      {Icon && <Icon aria-hidden="true" className="size-4 shrink-0 text-neutral-600" />}
      <p className="text-sm font-medium whitespace-nowrap">{title}</p>
      {count !== undefined && (
        <span className="rounded-full bg-neutral-100 px-1.5 text-xs text-neutral-700">{count}</span>
      )}
      {action && (
        <span className="ml-auto flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary-700">
          {action}
          <ArrowRightIcon aria-hidden="true" className="size-3.5" />
        </span>
      )}
    </div>
  )
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="mt-2 flex flex-col items-center gap-1 rounded-lg border border-dashed border-neutral-300 px-3 py-4 text-center">
      <span className="flex size-8 items-center justify-center rounded-full bg-neutral-100">
        <EyeIcon aria-hidden="true" className="size-4 text-neutral-500" />
      </span>
      <p className="text-xs font-medium">{title}</p>
      <p className="text-xs text-neutral-600">{description}</p>
    </div>
  )
}

/** A MEDDPICC letter coloured by its status: inline in the Feed's notes, or as a tile in Qualifications. */
export function QualificationBadge({
  field,
  status,
  size,
}: {
  field: MEDDPICCFieldKey
  status: OpportunityPage['qualifications'][number]['status'] | undefined
  size: 'inline' | 'tile'
}) {
  const { letter, subscript } = MEDDPICC_LETTERS[field]
  const style = status ? QUALIFICATION_STYLES[status] : undefined
  const name = style ? `${MEDDPICC_NAMES[field]}: ${style.name}` : MEDDPICC_NAMES[field]
  return (
    <span
      title={name}
      className={clsx(
        'rounded font-medium',
        style?.badge ?? 'bg-neutral-200 text-neutral-700',
        size === 'tile' ? 'inline-flex size-7 items-center justify-center text-sm' : 'px-1 text-xs',
      )}
    >
      <span aria-hidden="true">
        {letter}
        {subscript && <sub className="text-[0.65em]">{subscript}</sub>}
      </span>
      <span className="sr-only">{name}</span>
    </span>
  )
}
