import { describe, expect, it } from 'vitest'
import { getHelpArticle } from './help'
import { parseHelpArticleReview } from './help-review'

describe('parseHelpArticleReview', () => {
  it('reads a review with a quoted date', () => {
    expect(parseHelpArticleReview({ reviewedOn: '2026-12-18', reviewedBy: 'A Reviewer' })).toEqual({
      review: { reviewedOn: '2026-12-18', reviewedBy: 'A Reviewer' },
    })
  })

  it('reads an unquoted date, which YAML turns into a Date', () => {
    expect(parseHelpArticleReview({ reviewedOn: new Date('2026-12-18'), reviewedBy: 'A Reviewer' })).toEqual({
      review: { reviewedOn: '2026-12-18', reviewedBy: 'A Reviewer' },
    })
  })

  it.each([
    ['both left out', {}],
    ['both empty', { reviewedOn: '', reviewedBy: '' }],
    ['both blank (YAML null)', { reviewedOn: null, reviewedBy: null }],
  ])('treats an article as not reviewed when %s', (_name, frontmatter) => {
    expect(parseHelpArticleReview(frontmatter)).toEqual({})
  })

  it.each([
    ['a date without a reviewer', { reviewedOn: '2026-12-18' }, 'go together'],
    ['a reviewer without a date', { reviewedBy: 'A Reviewer' }, 'go together'],
    ['a date in another format', { reviewedOn: '18/12/2026', reviewedBy: 'A Reviewer' }, 'YYYY-MM-DD'],
    ['a date that does not exist', { reviewedOn: '2026-02-30', reviewedBy: 'A Reviewer' }, 'YYYY-MM-DD'],
    ['a reviewer that is not text', { reviewedOn: '2026-12-18', reviewedBy: 42 }, 'must be a date'],
  ])('reports %s', (_name, frontmatter, message) => {
    expect(parseHelpArticleReview(frontmatter).error).toContain(message)
  })
})

describe('reviewed articles', () => {
  it('reads the review on Opportunity Details', async () => {
    const article = await getHelpArticle('pages/opportunity-details')
    expect(article?.review).toEqual({ reviewedOn: '2026-12-18', reviewedBy: 'Aseem Asthana' })
  })

  it('leaves an unreviewed article without a review', async () => {
    const article = await getHelpArticle('pages/opportunity-details/health-indicators')
    expect(article?.review).toBeUndefined()
  })
})
