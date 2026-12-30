'use client'

import { fillTemplate } from '@/lib/demo-data/fill-template'
import { clsx } from 'clsx'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { PartLetter } from './PartLetter'

/**
 * Names the parts of a live widget, for an article with a section about each one. Every part gets a letter: in the row
 * of names above the widget, on the part itself (PartPin) and on the section's heading (PartLetter). Pointing at a
 * letter or name outlines the part, and clicking it goes to the section. The widget itself keeps working as usual.
 *
 * Without a PartsGuide around it, a widget has no pins or outlines, so other articles can show it plain.
 */

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export interface GuidePart {
  id: string
  name: string
  /** The section about it, on the same page, e.g. "#summary". */
  link: string
}

interface GuideState {
  parts: GuidePart[]
  /** A pin's name for screen readers. {name} is filled in. */
  pinLabel: string
  pointedId: string | null
  setPointedId: (id: string | null) => void
}

const GuideContext = createContext<GuideState | null>(null)

const LINK_CLASS =
  'rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500'

/** What a letter and a name share: they link to the section, and outline the part while pointed at or focused. */
function getLinkProps({ id, link }: GuidePart, setPointedId: GuideState['setPointedId']) {
  const point = () => setPointedId(id)
  const stopPointing = () => setPointedId(null)
  return { href: link, onMouseEnter: point, onMouseLeave: stopPointing, onFocus: point, onBlur: stopPointing }
}

interface PartsGuideProps {
  /** Accessible name for the row of names. */
  label: string
  pinLabel: string
  /** In the order of their letters. */
  parts: GuidePart[]
  children: ReactNode
}

export function PartsGuide({ label, pinLabel, parts, children }: PartsGuideProps) {
  const [pointedId, setPointedId] = useState<string | null>(null)
  return (
    <GuideContext value={{ parts, pinLabel, pointedId, setPointedId }}>
      <nav aria-label={label} className="mb-4 border-b border-neutral-200 pb-4">
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {parts.map((part, index) => (
            <li key={part.id}>
              <a
                {...getLinkProps(part, setPointedId)}
                className={clsx(LINK_CLASS, 'flex items-center text-sm text-primary-700 hover:underline')}
              >
                <PartLetter letter={LETTERS[index]!} />
                {part.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </GuideContext>
  )
}

/** A part's letter, next to its title in the widget. */
export function PartPin({ id }: { id: string }) {
  const guide = useContext(GuideContext)
  const index = guide?.parts.findIndex((part) => part.id === id) ?? -1
  const part = guide?.parts[index]
  if (!guide || !part) return null
  return (
    <a
      {...getLinkProps(part, guide.setPointedId)}
      aria-label={fillTemplate(guide.pinLabel, { name: part.name })}
      data-pin={id}
      className={clsx(LINK_CLASS, 'mr-2 flex shrink-0 *:mr-0')}
    >
      <PartLetter letter={LETTERS[index]!} />
    </a>
  )
}

/** The props that let a part be outlined. Spread them on its element. */
export function usePartOutline() {
  const guide = useContext(GuideContext)
  return (id: string, className?: string) => {
    const isPointedAt = guide?.pointedId === id
    return {
      'data-pointed-at': isPointedAt || undefined,
      className: clsx(className, isPointedAt && 'rounded-lg outline-2 outline-offset-4 outline-primary-500'),
    }
  }
}
