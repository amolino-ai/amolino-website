import { Link } from '@/components/Link'
import { ArrowRightIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export const WIREFRAME_BOX_CLASS = 'min-w-0 rounded-lg bg-white text-neutral-900 ring-1'
const HOVER_CLASS = 'transition-colors hover:bg-primary-50/50 hover:ring-primary-300'

interface WireframeBoxProps {
  /** The piece's id, so tests can find its box. */
  piece: string
  /** Read out by screen readers when the piece has no help page. */
  name: string
  /** The piece's help page, if it has one. */
  link?: { href: string; label: string }
  /** Display and padding. */
  className: string
  /** What the piece looks like. Nothing in it may be interactive, because the whole box can be a link. */
  children: ReactNode
}

/** One piece of a page wireframe in its box, highlighted on hover. With a help page, the whole box is a link to it. */
export function WireframeBox({ piece, name, link, className, children }: WireframeBoxProps) {
  if (!link) {
    return (
      <div
        role="group"
        aria-label={name}
        data-piece={piece}
        className={clsx(WIREFRAME_BOX_CLASS, HOVER_CLASS, 'ring-neutral-200', className)}
      >
        {children}
      </div>
    )
  }
  return (
    <Link
      href={link.href}
      aria-label={link.label}
      data-piece={piece}
      className={clsx(
        WIREFRAME_BOX_CLASS,
        HOVER_CLASS,
        'group ring-primary-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
        className,
      )}
    >
      {children}
      {/* Always shown, so readers on touch screens (no hover) can see which pieces open a help page. */}
      <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary-700 group-hover:underline">
        {link.label}
        <ArrowRightIcon aria-hidden="true" className="size-3.5" />
      </span>
    </Link>
  )
}
