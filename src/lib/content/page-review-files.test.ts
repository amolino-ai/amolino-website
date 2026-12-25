import fs from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { appMdxPages, getPageReviewsByPath, SLUG_PLACEHOLDER, YAML_PAGE_FILES, yamlPages } from './page-review-files'
import { ReviewStatus } from './review-status'

const CONTENT_DIR = 'content'

describe('YAML_PAGE_FILES', () => {
  it('names files and folders that exist', () => {
    for (const file of Object.values(YAML_PAGE_FILES)) {
      const target = file.includes(SLUG_PLACEHOLDER) ? path.dirname(file) : file
      expect(fs.existsSync(path.join(CONTENT_DIR, target)), `content/${target}`).toBe(true)
    }
  })

  it('puts [slug] in both the URL and the file, or in neither', () => {
    for (const [pagePath, file] of Object.entries(YAML_PAGE_FILES)) {
      expect(pagePath.includes(SLUG_PLACEHOLDER), pagePath).toBe(file.includes(SLUG_PLACEHOLDER))
    }
  })
})

describe('yamlPages', () => {
  const pages = new Map(yamlPages().map((page) => [page.path, page.file]))

  it('expands a [slug] row to one page per YAML file in its folder', () => {
    expect(pages.get('/benefits/win-more-deals')).toBe('content/pages/benefits/win-more-deals.yaml')
    expect(pages.get('/features/close-deals-faster/deal-risk-radar')).toBe(
      'content/pages/features/close-deals-faster/deal-risk-radar.yaml',
    )
  })

  it('leaves out files another row names, and files that are hidden', () => {
    expect(pages.has('/product/overview')).toBe(false)
    expect(pages.has('/use-cases/overview')).toBe(false)
    expect(pages.get('/features')).toBe('content/pages/features/overview.yaml')
    expect(pages.has('/features/win-more-deals/engagement-intelligence')).toBe(false)
  })
})

describe('appMdxPages', () => {
  it('finds page.mdx files in src/app by their route', () => {
    const pages = new Map(appMdxPages().map((page) => [page.path, page.file]))
    expect(pages.get('/company/privacy')).toBe('src/app/company/privacy/page.mdx')
    expect(pages.has('/mdx')).toBe(false)
  })
})

describe('getPageReviewsByPath', () => {
  const reviews = getPageReviewsByPath()

  it('reads a reviewed MDX page', () => {
    const page = reviews['/help/pages/opportunity-details/health-indicators/health-rating']
    expect(page.status).toBe(ReviewStatus.Reviewed)
  })

  it('counts a content file without review fields as not reviewed', () => {
    expect(reviews['/pricing'].status).toBe(ReviewStatus.Unreviewed)
    expect(reviews['/company/privacy'].status).toBe(ReviewStatus.Unreviewed)
  })

  it('leaves out pages built in code', () => {
    expect(reviews['/company']).toBeUndefined()
  })
})
