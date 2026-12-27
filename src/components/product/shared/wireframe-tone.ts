import { clsx } from 'clsx'

/**
 * How a WireframeBox without a link is colored. In its own file, without 'use client', because server components can't
 * read a client file's values.
 */
export enum WireframeTone {
  White = 'white',
  /** White with a dashed outline, for something that's left out. */
  Dashed = 'dashed',
  Orange = 'orange',
  Purple = 'purple',
}

/** On hover, for white boxes. */
export const WIREFRAME_HIGHLIGHT_CLASS = 'hover:bg-primary-50/50'

export const WIREFRAME_TONE_CLASS: Record<WireframeTone, string> = {
  [WireframeTone.White]: clsx('bg-white ring-1 ring-neutral-200', WIREFRAME_HIGHLIGHT_CLASS),
  [WireframeTone.Dashed]: clsx('border border-dashed border-neutral-400 bg-white', WIREFRAME_HIGHLIGHT_CLASS),
  [WireframeTone.Orange]: 'bg-secondary-50 ring-1 ring-secondary-300',
  [WireframeTone.Purple]: 'bg-tertiary-50 ring-1 ring-tertiary-300',
}
