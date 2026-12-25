import { DEV_MODE_PLACEHOLDERS, getDevModeCopy, type DevModeCopy } from '@/lib/content/dev-mode-copy'
import { getHelpSections } from '@/lib/content/help'
import { getPageReviewsByPath } from '@/lib/content/page-review-files'
import { PageArea, ReviewStatus, type PageReviewStatus } from '@/lib/content/review-status'
import {
  DevModeTone,
  type DevModeBannerEntry,
  type DevModeBannerLabels,
  type DevModePageGroup,
  type DevModePageMessage,
} from '@/lib/dev-mode'
import dayjs from 'dayjs'
import { Suspense } from 'react'

/** Same date format as the "Reviewed … by …" line on help articles. */
const REVIEW_DATE_FORMAT = 'MMMM D, YYYY'

/** A help article's section is the URL segment after /help: /help/concepts/x -> concepts. */
const HELP_SECTION_SEGMENT = 1

/** The menu group of a page: its area, or for a help article its Help center section. */
function groupId(page: PageReviewStatus): string {
  if (page.area !== PageArea.Help) return page.area
  return `${page.area}/${page.path.split('/').filter(Boolean)[HELP_SECTION_SEGMENT]}`
}

/** Menu headings in order: Website, each Help center section in tab order, Blog, Glossary. */
async function getPageGroups(copy: DevModeCopy): Promise<DevModePageGroup[]> {
  const helpSections = await getHelpSections()
  return [
    { id: PageArea.Website, title: copy.groups.website },
    ...helpSections.map((section) => ({
      id: `${PageArea.Help}/${section.slug}`,
      title: copy.groups.helpSection.replace(DEV_MODE_PLACEHOLDERS.section, section.title),
    })),
    { id: PageArea.Blog, title: copy.groups.blog },
    { id: PageArea.Glossary, title: copy.groups.glossary },
  ]
}

function toMessage(page: PageReviewStatus, copy: DevModeCopy): DevModePageMessage {
  const file = page.file
  switch (page.status) {
    case ReviewStatus.Reviewed: {
      const review = {
        date: dayjs(page.review?.reviewedOn).format(REVIEW_DATE_FORMAT),
        by: page.review?.reviewedBy ?? '',
      }
      return {
        tone: DevModeTone.Reviewed,
        message: copy.reviewed
          .replace(DEV_MODE_PLACEHOLDERS.date, review.date)
          .replace(DEV_MODE_PLACEHOLDERS.name, review.by),
        file,
        review,
      }
    }
    case ReviewStatus.Invalid:
      return {
        tone: DevModeTone.Invalid,
        message: copy.invalid.replace(DEV_MODE_PLACEHOLDERS.error, page.error ?? ''),
        file,
      }
    case ReviewStatus.Unreviewed:
      return { tone: DevModeTone.NotReviewed, message: copy.notReviewed, file }
    case ReviewStatus.BuiltInCode:
      return { tone: DevModeTone.BuiltInCode, message: copy.builtInCode, file }
  }
}

/**
 * Dev mode's review banner, for the top of every page. Renders nothing outside `next dev`, so production
 * builds never read the review files or ship the banner. In dev it stays hidden until ?dev_mode=true.
 */
export async function DevModeBanner() {
  if (process.env.NODE_ENV !== 'development') return null
  // Imported here, not at the top, so production builds drop the client part from the browser bundle too.
  const { DevModeBannerBar } = await import('./DevModeBannerBar')

  const copy = await getDevModeCopy()
  const entries: Record<string, DevModeBannerEntry> = Object.fromEntries(
    Object.entries(getPageReviewsByPath()).map(([pagePath, page]) => [
      pagePath,
      { ...toMessage(page, copy), group: groupId(page) },
    ]),
  )
  const reviewedCount = Object.values(entries).filter((entry) => entry.tone === DevModeTone.Reviewed).length
  const labels: DevModeBannerLabels = {
    label: copy.label,
    turnOff: copy.turnOff,
    reviewedMenu: copy.reviewedMenu.replace(DEV_MODE_PLACEHOLDERS.count, String(reviewedCount)),
    notReviewedMenu: copy.notReviewedMenu.replace(
      DEV_MODE_PLACEHOLDERS.count,
      String(Object.keys(entries).length - reviewedCount),
    ),
    invalidTag: copy.invalidTag,
  }
  return (
    <Suspense fallback={null}>
      <DevModeBannerBar
        entries={entries}
        groups={await getPageGroups(copy)}
        builtInCode={{ tone: DevModeTone.BuiltInCode, message: copy.builtInCode }}
        labels={labels}
      />
    </Suspense>
  )
}
