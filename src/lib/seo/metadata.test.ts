import { readFileSync } from 'node:fs'
import path from 'node:path'
import yaml from 'js-yaml'
import { describe, expect, it } from 'vitest'
import { buildMetadata, formatTitle, getPageMetadata, TITLE_MAX_LENGTH } from './metadata'
import { breadcrumbJsonLd, toJsonLdScript } from './structured-data'

const DESCRIPTION_MIN_LENGTH = 120
const DESCRIPTION_MAX_LENGTH = 160
const TITLE_MIN_LENGTH = 30

const pagesSeo = yaml.load(readFileSync(path.join(process.cwd(), 'content/seo/pages.yaml'), 'utf8')) as Record<
  string,
  { title: string; description: string; noindex?: boolean }
>

describe('formatTitle', () => {
  it('appends the brand when it fits', () => {
    expect(formatTitle('Pricing Plans for Sales Teams')).toBe('Pricing Plans for Sales Teams | AmolinoAI')
  })

  it('leaves a title that already names the brand alone', () => {
    expect(formatTitle('AmolinoAI vs HubSpot Sales Forecasting')).toBe('AmolinoAI vs HubSpot Sales Forecasting')
  })

  it('drops the brand rather than going over the length limit', () => {
    const longTitle = 'Revenue Linearity: Even Quarterly Bookings Explained'
    expect(formatTitle(longTitle)).toBe(longTitle)
  })
})

describe('buildMetadata', () => {
  const metadata = buildMetadata({ path: '/pricing', title: 'Pricing Plans for Sales Teams', description: 'Plans.' })

  it('sets the canonical URL and Open Graph URL to the page path', () => {
    expect(metadata.alternates?.canonical).toBe('/pricing')
    expect(metadata.openGraph).toMatchObject({ url: '/pricing', siteName: 'AmolinoAI' })
  })

  it('uses an absolute title so nested layouts cannot re-template it', () => {
    expect(metadata.title).toEqual({ absolute: 'Pricing Plans for Sales Teams | AmolinoAI' })
  })

  it('falls back to the site image', () => {
    expect(metadata.openGraph?.images).toEqual([expect.objectContaining({ url: '/screenshots/opportunity-details-compass.png' })])
  })

  it('adds robots noindex only when asked', () => {
    expect(metadata.robots).toBeUndefined()
    expect(buildMetadata({ path: '/x', title: 'X', description: 'X', noindex: true }).robots).toEqual({
      index: false,
      follow: false,
    })
  })
})

describe('content/seo/pages.yaml', () => {
  const indexable = Object.entries(pagesSeo).filter(([, page]) => !page.noindex)

  it.each(indexable)('%s has a search-friendly title length', (pagePath, page) => {
    const title = formatTitle(page.title)
    expect(title.length).toBeGreaterThanOrEqual(TITLE_MIN_LENGTH)
    expect(title.length).toBeLessThanOrEqual(TITLE_MAX_LENGTH)
    expect(getPageMetadata(pagePath).title).toEqual({ absolute: title })
  })

  it.each(indexable)('%s has a search-friendly description length', (_pagePath, page) => {
    expect(page.description.length).toBeGreaterThanOrEqual(DESCRIPTION_MIN_LENGTH)
    expect(page.description.length).toBeLessThanOrEqual(DESCRIPTION_MAX_LENGTH)
  })

  it('throws for a page with no entry, so a missing entry fails the build', () => {
    expect(() => getPageMetadata('/no-such-page')).toThrow(/No SEO entry/)
  })
})

describe('structured data', () => {
  it('builds a breadcrumb trail starting at Home, leaving the current page without a URL', () => {
    const trail = breadcrumbJsonLd([{ label: 'Blog', href: '/blog' }, { label: 'A post' }])
    expect(trail.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://amolino.ai/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://amolino.ai/blog' },
      { '@type': 'ListItem', position: 3, name: 'A post', item: undefined },
    ])
  })

  it('escapes "<" so JSON-LD cannot close its script tag', () => {
    const html = toJsonLdScript({ name: '</script><script>alert(1)</script>' }).dangerouslySetInnerHTML.__html
    expect(html).not.toContain('</script>')
    expect(JSON.parse(html)).toEqual({ name: '</script><script>alert(1)</script>' })
  })
})
