'use client'

import { Link } from '@/components/Link'
import { ArrowRightIcon } from '@heroicons/react/20/solid'
import { Tooltip } from '@mantine/core'
import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export const WIREFRAME_BOX_CLASS = 'min-w-0 rounded-lg bg-white text-neutral-900 ring-1'

/**
 * On hover (or keyboard focus) a box is highlighted and lifts off the page. The strip under a lifted box (`after:`) is
 * as tall as the lift, so the pointer is still on the box when it is at the bottom edge; without it the box flickers.
 */
const ACTIVE_CLASS = clsx(
  'relative transition duration-200',
  'hover:z-10 hover:-translate-y-1 hover:bg-primary-50/50 hover:shadow-lg hover:ring-primary-300',
  'focus-visible:z-10 focus-visible:-translate-y-1 focus-visible:shadow-lg',
  "hover:after:absolute hover:after:inset-x-0 hover:after:top-full hover:after:h-1 hover:after:content-['']",
  'motion-reduce:transform-none motion-reduce:transition-none',
)

const EXPLANATION_WIDTH_PX = 260
/** Long enough that moving the pointer across the wireframe doesn't flash every box's explanation. */
const EXPLANATION_DELAY_MS = 150
/** Clears the lifted box. */
const EXPLANATION_OFFSET_PX = 10

interface WireframeBoxProps {
  /** The piece's id, so tests can find its box. */
  piece: string
  name: string
  /** What this part of the page is for, in a sentence or two. Shown above the box on hover, focus or tap. */
  description: string
  /** The piece's help page, if it has one. */
  link?: { href: string; label: string }
  /** Leaves the link's text out of the box, for boxes too small for it. Screen readers still get it. */
  isLinkTextHidden?: boolean
  /** Display and padding. */
  className: string
  /** What the piece looks like. Nothing in it may be interactive, because the whole box can be a link. */
  children: ReactNode
}

/**
 * One piece of a page wireframe in its box. Hovering it lifts it and explains what that part of the page is. With a
 * help page, the whole box is a link to it.
 */
export function WireframeBox({
  piece,
  name,
  description,
  link,
  isLinkTextHidden = false,
  className,
  children,
}: WireframeBoxProps) {
  return (
    <Tooltip
      label={
        <>
          <span className="block text-sm font-semibold">{name}</span>
          <span className="mt-0.5 block text-sm">{description}</span>
        </>
      }
      multiline
      w={EXPLANATION_WIDTH_PX}
      withArrow
      offset={EXPLANATION_OFFSET_PX}
      openDelay={EXPLANATION_DELAY_MS}
      events={{ hover: true, focus: true, touch: true }}
      classNames={{ tooltip: 'rounded-lg bg-neutral-900 px-3 py-2 text-white' }}
    >
      {link ? (
        <Link
          href={link.href}
          aria-label={link.label}
          data-piece={piece}
          className={clsx(
            WIREFRAME_BOX_CLASS,
            ACTIVE_CLASS,
            'group ring-primary-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
            className,
          )}
        >
          {children}
          {/* Shown without hovering, so readers on touch screens can see that the box opens a help page. */}
          {!isLinkTextHidden && (
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary-700 group-hover:underline">
              {link.label}
              <ArrowRightIcon aria-hidden="true" className="size-3.5" />
            </span>
          )}
        </Link>
      ) : (
        <div
          role="group"
          aria-label={name}
          data-piece={piece}
          className={clsx(WIREFRAME_BOX_CLASS, ACTIVE_CLASS, 'ring-neutral-200', className)}
        >
          {/* A box that isn't a link can't take focus, so screen readers get its explanation here. */}
          <span className="sr-only">{description}</span>
          {children}
        </div>
      )}
    </Tooltip>
  )
}
