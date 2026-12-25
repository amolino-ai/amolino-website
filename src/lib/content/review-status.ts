import { parseHelpArticleReview } from './help-review'
import type { HelpArticleReview } from './types'

export enum ReviewStatus {
  /** The page's MDX frontmatter or YAML file has both reviewedOn and reviewedBy. */
  Reviewed = 'reviewed',
  /** The page has an MDX or YAML file, but no review yet (or no frontmatter). */
  Unreviewed = 'unreviewed',
  /** reviewedOn / reviewedBy are filled in wrongly (only one of them, or a bad date). */
  Invalid = 'invalid',
  /** No MDX or YAML file to hold a review: the page is built in code. */
  BuiltInCode = 'built-in-code',
}

/** The part of the site a page belongs to, in report order. */
export enum PageArea {
  Website = 'Website',
  Help = 'Help center',
  Blog = 'Blog',
  Glossary = 'Glossary',
}

/** The first URL segment of each area other than Website. */
const AREA_BY_FIRST_SEGMENT: Record<string, PageArea> = {
  help: PageArea.Help,
  blog: PageArea.Blog,
  glossary: PageArea.Glossary,
}

/** The name used for the home page ("/") when grouping pages by their first URL segment. */
export const HOME_SEGMENT = 'home'

export interface PageReviewStatus {
  path: string
  area: PageArea
  /** The file the page comes from (MDX, or page.tsx for a page built in code), if known. */
  file?: string
  status: ReviewStatus
  review?: HelpArticleReview
  /** YYYY-MM-DD from the frontmatter's lastUpdated, or publishedAt if it has none. */
  lastUpdated?: string
  error?: string
}

/** The first segment of a URL path: /help/pages/x -> help, and / -> home. */
export function getFirstSegment(pagePath: string): string {
  return pagePath.split('/').find(Boolean) ?? HOME_SEGMENT
}

export function getPageArea(pagePath: string): PageArea {
  return AREA_BY_FIRST_SEGMENT[getFirstSegment(pagePath)] ?? PageArea.Website
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/
const ISO_DAY_LENGTH = 10

/** The day part (YYYY-MM-DD) of a frontmatter date, which YAML may give as text or as a Date. */
function toIsoDay(value: unknown): string | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value.toISOString().slice(0, ISO_DAY_LENGTH)
  }
  return typeof value === 'string' && ISO_DAY.test(value) ? value.slice(0, ISO_DAY_LENGTH) : undefined
}

/**
 * The review status of one page. `frontmatter` is the MDX frontmatter or the YAML file's top level, or
 * null when the page is built in code and has no content file.
 */
export function getPageReviewStatus(
  page: { path: string; file?: string },
  frontmatter: Record<string, unknown> | null,
): PageReviewStatus {
  const base = { ...page, area: getPageArea(page.path) }
  if (frontmatter === null) {
    return { ...base, status: ReviewStatus.BuiltInCode }
  }
  const lastUpdated = toIsoDay(frontmatter.lastUpdated) ?? toIsoDay(frontmatter.publishedAt)
  const withDate = lastUpdated ? { ...base, lastUpdated } : base
  const { review, error } = parseHelpArticleReview(frontmatter)
  if (error) return { ...withDate, status: ReviewStatus.Invalid, error }
  if (review) return { ...withDate, status: ReviewStatus.Reviewed, review }
  return { ...withDate, status: ReviewStatus.Unreviewed }
}
