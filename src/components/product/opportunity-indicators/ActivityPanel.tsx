import type { APITimelineItem, OpportunityHighlight } from '@/lib/demo-data/app-types.generated'
import { formatDate } from '@/lib/demo-data/format'
import {
  DocumentKind,
  getDocumentKind,
  getFileName,
  getTimelineKind,
  groupTimelineByMonth,
  type IndicatorOpportunity,
} from '@/lib/demo-data/opportunity-indicators'
import type { OpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { CheckIcon, ChevronRightIcon, MinusIcon, PlusIcon, StarIcon } from '@heroicons/react/20/solid'
import { ClipboardDocumentIcon, DocumentIcon, EnvelopeIcon, FlagIcon } from '@heroicons/react/24/outline'
import { clsx } from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { APP_LABELS } from './labels'

/** ActivityDrawerContent.tsx's two views. */
enum ActivityView {
  All = 'all',
  Highlights = 'highlights',
}

/** Timeline.tsx: how long the copy button shows its "copied" tick. */
const COPIED_FEEDBACK_MS = 1000

/** Timeline/helpers.tsx getDocumentIconByIds */
const TIMELINE_ICONS = {
  [DocumentKind.Email]: EnvelopeIcon,
  [DocumentKind.File]: DocumentIcon,
  [DocumentKind.Other]: FlagIcon,
} as const

interface ActivityPanelProps {
  opportunity: IndicatorOpportunity
  copy: OpportunityIndicatorsCopy
}

/** The Activity drawer (ActivityDrawerContent.tsx): every activity by month, or the week's highlights. */
export function ActivityPanel({ opportunity, copy }: ActivityPanelProps) {
  const [view, setView] = useState(ActivityView.All)
  const filterClass =
    'flex items-center gap-1.5 rounded-md border px-1.5 py-1 focus-visible:outline-2 focus-visible:outline-primary-500'

  return (
    <div className="px-6 pt-2 pb-6">
      <div className="my-4 flex gap-2">
        {[ActivityView.All, ActivityView.Highlights].map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={view === option}
            onClick={() => setView(option)}
            className={clsx(
              filterClass,
              view === option
                ? 'border-transparent bg-primary-100 text-primary-800'
                : 'border-neutral-200 bg-white text-neutral-600',
            )}
          >
            {option === ActivityView.Highlights && <StarIcon aria-hidden="true" className="size-4" />}
            <span className="text-xs font-semibold">
              {option === ActivityView.All ? APP_LABELS.allActivities : APP_LABELS.highlights}
            </span>
          </button>
        ))}
      </div>
      {view === ActivityView.All ? (
        <Timeline key={opportunity.id} items={opportunity.timeline} copy={copy} />
      ) : (
        <Highlights highlights={opportunity.highlights} />
      )}
    </div>
  )
}

/** AllActivitiesContent.tsx + Timeline.tsx */
function Timeline({ items, copy }: { items: APITimelineItem[]; copy: OpportunityIndicatorsCopy }) {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [noticeId, setNoticeId] = useState<string | null>(null)
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => clearTimeout(copiedTimer.current ?? undefined), [])

  if (items.length === 0) return <p className="py-6 text-center text-sm text-neutral-600">{APP_LABELS.noActivity}</p>

  const copySummary = (item: APITimelineItem) => {
    if (!navigator.clipboard || copiedId === item.id) return
    navigator.clipboard
      .writeText(item.summary ?? '')
      .then(() => {
        setCopiedId(item.id)
        clearTimeout(copiedTimer.current ?? undefined)
        copiedTimer.current = setTimeout(() => setCopiedId(null), COPIED_FEEDBACK_MS)
      })
      .catch(() => setCopiedId(null))
  }

  const groups = groupTimelineByMonth(items)
  return (
    <div className="divide-y divide-neutral-200">
      {groups.map((group) => (
        <div key={group.title} className="py-4 first:pt-0">
          <h4 className="mb-3 text-sm font-semibold text-neutral-900">{group.title}</h4>
          <ol>
            {group.items.map((item, index) => {
              const Icon = TIMELINE_ICONS[getTimelineKind(item)]
              const isLast = index === group.items.length - 1
              const isCopied = copiedId === item.id
              return (
                <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">
                  <div className="relative flex flex-col items-center">
                    <span className="flex size-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-neutral-950/5">
                      <Icon aria-hidden="true" className="size-4 text-neutral-600" />
                    </span>
                    {!isLast && <span aria-hidden="true" className="mt-1 w-px flex-1 bg-neutral-200" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-neutral-900">{item.summary ?? '-'}</p>
                    <p className="mt-1 text-xs text-neutral-600">{formatDate(item.date, 'dayTime')}</p>
                    {item.document_ids.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {item.document_ids.map((id) => (
                          <DocumentButton key={id} documentId={id} onClick={() => setNoticeId(item.id)} />
                        ))}
                      </div>
                    )}
                    <p aria-live="polite" className="text-xs text-neutral-600">
                      {noticeId === item.id && <span className="mt-2 block">{copy.documentPreviewUnavailable}</span>}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copySummary(item)}
                    aria-label={isCopied ? copy.copiedSummary : copy.copySummary}
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-primary-500"
                  >
                    {isCopied ? (
                      <CheckIcon aria-hidden="true" className="size-4 text-success-600" />
                    ) : (
                      <ClipboardDocumentIcon aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      ))}
    </div>
  )
}

/**
 * TimelineDetailsButton.tsx: "View mail" for an email, the file name for a file. The app opens the document;
 * the sample has no documents, so clicking says so instead.
 */
function DocumentButton({ documentId, onClick }: { documentId: string; onClick: () => void }) {
  const kind = getDocumentKind(documentId)
  if (kind === DocumentKind.Other) return null
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-3 flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-neutral-900 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-primary-500"
    >
      {kind === DocumentKind.Email ? (
        <>
          <span className="text-xs font-bold">{APP_LABELS.viewMail}</span>
          <ChevronRightIcon aria-hidden="true" className="size-3.5" />
        </>
      ) : (
        <>
          <DocumentIcon aria-hidden="true" className="size-5 text-neutral-600" />
          <span className="text-xs font-bold">{getFileName(documentId)}</span>
        </>
      )}
    </button>
  )
}

/** HighlightsContent.tsx */
function Highlights({ highlights }: { highlights: OpportunityHighlight[] }) {
  if (highlights.length === 0) {
    return <p className="py-6 text-center text-sm text-neutral-600">{APP_LABELS.noHighlights}</p>
  }
  return (
    <ul className="flex flex-col gap-3">
      {highlights.map((highlight, index) => {
        const isPositive = highlight.type === 'positive'
        const Icon = isPositive ? PlusIcon : MinusIcon
        return (
          <li key={`${highlight.type}-${index}`} className="flex gap-2">
            <span
              role="img"
              aria-label={isPositive ? APP_LABELS.positiveHighlight : APP_LABELS.negativeHighlight}
              className="mt-0.5 shrink-0"
            >
              <Icon aria-hidden="true" className={clsx('size-4', isPositive ? 'text-success-600' : 'text-error-500')} />
            </span>
            <p className="text-sm text-neutral-600">
              <span className="font-semibold text-neutral-900">{highlight.title}:</span> {highlight.detail}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
