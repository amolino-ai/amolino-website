import { describe, expect, it } from 'vitest'
import { getFirstSegment, getPageArea, getPageReviewStatus, PageArea, ReviewStatus } from './review-status'

const PAGE = { path: '/help/pages/opportunity-details', file: 'content/help/pages/opportunity-details.mdx' }

describe('getPageReviewStatus', () => {
  it('reports a page without a content file as built in code', () => {
    expect(getPageReviewStatus({ path: '/company' }, null)).toEqual({
      path: '/company',
      area: PageArea.Website,
      status: ReviewStatus.BuiltInCode,
    })
  })

  it('reports a reviewed page with its date and reviewer', () => {
    const status = getPageReviewStatus(PAGE, {
      title: 'Opportunity Details',
      reviewedOn: '2026-12-18',
      reviewedBy: 'A. Reviewer',
    })
    expect(status.status).toBe(ReviewStatus.Reviewed)
    expect(status.review).toEqual({ reviewedOn: '2026-12-18', reviewedBy: 'A. Reviewer' })
  })

  it('reports a page with frontmatter but no review as unreviewed', () => {
    expect(getPageReviewStatus(PAGE, { title: 'Opportunity Details' }).status).toBe(ReviewStatus.Unreviewed)
    expect(getPageReviewStatus(PAGE, { title: 'Opportunity Details', reviewedOn: '', reviewedBy: '' }).status).toBe(
      ReviewStatus.Unreviewed,
    )
  })

  it('reports a half-filled review as invalid', () => {
    const status = getPageReviewStatus(PAGE, { title: 'Opportunity Details', reviewedOn: '2026-12-18' })
    expect(status.status).toBe(ReviewStatus.Invalid)
    expect(status.error).toBeDefined()
  })

  it('takes the last-updated day from lastUpdated, or publishedAt when there is none', () => {
    expect(getPageReviewStatus(PAGE, { publishedAt: '2025-06-10T14:30:00Z' }).lastUpdated).toBe('2025-06-10')
    expect(
      getPageReviewStatus(PAGE, { publishedAt: '2026-12-16', lastUpdated: new Date('2026-12-18') }).lastUpdated,
    ).toBe('2026-12-18')
  })
})

describe('getPageArea', () => {
  it('groups pages by their first URL segment', () => {
    expect(getPageArea('/help/pages/opportunity-details')).toBe(PageArea.Help)
    expect(getPageArea('/blog')).toBe(PageArea.Blog)
    expect(getPageArea('/glossary/sales-opportunity')).toBe(PageArea.Glossary)
    expect(getPageArea('/features/win-more-deals/coaching-advisor')).toBe(PageArea.Website)
    expect(getPageArea('/')).toBe(PageArea.Website)
    expect(getFirstSegment('/')).toBe('home')
  })
})
