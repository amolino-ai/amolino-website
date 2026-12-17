'use client'

import type { Explainer as ExplainerContent } from '@/lib/demo-data/explainer-copy'
import { VerdictTone } from '@/lib/demo-data/explainer-types'
import { CheckCircleIcon, NoSymbolIcon } from '@heroicons/react/24/outline'
import { clsx } from 'clsx'
import { useId, useRef, useState } from 'react'
import { DetailsLayout } from '../shared/DetailsLayout'

/**
 * A list of examples and what Amolino does with each: click one to see the verdict, the facts that follow from it
 * and why. Everything it says comes from the explainer's YAML file, so the same widget can explain any concept that
 * comes down to "which of these counts?".
 *
 * Text sizes sit on a span inside each button: a global, unlayered `button { font: inherit }` rule on the site
 * beats Tailwind's text-* utilities on buttons.
 */

/** The details' icon: a tick for examples Amolino uses, a no-entry sign for ones it ignores. */
const TONE_ICONS = {
  [VerdictTone.Used]: CheckCircleIcon,
  [VerdictTone.Ignored]: NoSymbolIcon,
} as const

export function Explainer({ content }: { content: ExplainerContent }) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const titleId = useId()
  const listId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  const selected = content.items.find((item) => item.id === selectedId) ?? null

  const select = (id: string) => {
    setSelectedId(id)
    requestAnimationFrame(() => titleRef.current?.focus())
  }
  const close = () => {
    const closing = selectedId
    setSelectedId(null)
    if (closing) requestAnimationFrame(() => itemRefs.current[closing]?.focus())
  }

  return (
    <div className="@container">
      <p className="text-sm text-neutral-700">{content.intro}</p>
      <DetailsLayout
        columnsClass="@2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
        list={
          <div>
            <p id={listId} className="text-xs font-semibold tracking-wide text-neutral-600 uppercase">
              {content.listLabel}
            </p>
            <ul aria-labelledby={listId} className="mt-2 flex flex-col gap-2">
              {content.items.map((item) => {
                const isSelected = item.id === selectedId
                return (
                  <li key={item.id}>
                    <button
                      ref={(node) => {
                        itemRefs.current[item.id] = node
                      }}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => select(item.id)}
                      className={clsx(
                        'flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
                        isSelected ? 'bg-primary-50 ring-primary-300' : 'bg-white ring-neutral-200 hover:bg-neutral-50',
                      )}
                    >
                      <span className="text-xs font-medium text-neutral-600">{item.source}</span>
                      <span className="text-sm text-neutral-900">&ldquo;{item.text}&rdquo;</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        }
        details={
          selected && {
            title: selected.verdict.label,
            icon: TONE_ICONS[selected.verdict.tone],
            content: (
              <div className="flex flex-col gap-3 p-4">
                <blockquote className="border-l-2 border-neutral-200 pl-3 text-sm text-neutral-600">
                  <p className="text-xs font-medium">{selected.source}</p>
                  <p className="mt-0.5">&ldquo;{selected.text}&rdquo;</p>
                </blockquote>
                {selected.facts.length > 0 && (
                  <dl className="flex flex-col gap-1.5 text-sm">
                    {selected.facts.map((fact) => (
                      <div key={fact.label} className="flex justify-between gap-3">
                        <dt className="text-neutral-600">{fact.label}</dt>
                        <dd className="text-right font-medium text-neutral-900">{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <p className="text-sm text-neutral-700">{selected.explanation}</p>
              </div>
            ),
          }
        }
        emptyText={content.emptyText}
        backLabel={content.listLabel}
        closeLabel={content.closeLabel}
        onClose={close}
        titleId={titleId}
        titleRef={titleRef}
      />
    </div>
  )
}
