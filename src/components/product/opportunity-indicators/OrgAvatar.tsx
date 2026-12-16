import { getInitials } from '@/lib/demo-data/opportunity-indicators'
import { clsx } from 'clsx'

const SIZES = {
  /** The Competitors row's stack (AvatarsList size 20): room for one letter. */
  sm: { className: 'size-5 text-[10px] ring-2 ring-white', initials: 1 },
  /** The Competitors drawer (OrgAvatar size 32). */
  md: { className: 'size-8 text-xs', initials: 2 },
} as const

/**
 * A company's initials in a circle. The app shows the company's logo when it has one; sample companies are
 * fictional and have none, so this is the app's fallback.
 */
export function OrgAvatar({ name, size }: { name: string; size: keyof typeof SIZES }) {
  return (
    <span
      className={clsx(
        'flex shrink-0 items-center justify-center rounded-full bg-neutral-200 font-semibold text-neutral-700',
        SIZES[size].className,
      )}
    >
      {getInitials(name, SIZES[size].initials)}
    </span>
  )
}
