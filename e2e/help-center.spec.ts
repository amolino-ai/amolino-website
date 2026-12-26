/**
 * The Help Center's section tabs: their order, switching between them, links that open a tab (/help#pages),
 * and nested child articles. Also the related-link boxes in an article's sidebar. Sections and articles come from the same loader the page uses, so adding
 * articles or sections doesn't break these tests.
 */
import { expect, test, type Page } from '@playwright/test'
import { getHelpSections, getRelatedHelpArticles } from '../src/lib/content/help'
import type { HelpSection } from '../src/lib/content/types'

const HELP_PATH = '/help'
const PHONE = { width: 375, height: 812 } as const

let sections: HelpSection[]

test.beforeAll(async () => {
  sections = await getHelpSections()
})

function tabFor(page: Page, section: HelpSection) {
  return page.getByRole('tab', { name: new RegExp(`^${escapeRegExp(section.title)}`) })
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

test('shows one tab per section, in order, with the first selected', async ({ page }) => {
  await page.goto(HELP_PATH)

  const tabs = page.getByRole('tab')
  await expect(tabs).toHaveCount(sections.length)
  for (const [index, section] of sections.entries()) {
    await expect(tabs.nth(index)).toContainText(section.title)
    await expect(tabs.nth(index)).toContainText(String(section.articles.length))
  }
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true')
})

test('selecting a tab shows its articles and puts the section in the address', async ({ page }) => {
  await page.goto(HELP_PATH)

  // Last to first, so every click changes the selection (the first tab starts selected).
  for (const section of [...sections].reverse()) {
    await tabFor(page, section).click()
    await expect(tabFor(page, section)).toHaveAttribute('aria-selected', 'true')
    await expect(page).toHaveURL(new RegExp(`#${section.slug}$`))
    const panel = page.getByRole('tabpanel')
    for (const article of section.articles) {
      await expect(panel.getByRole('link', { name: article.title, exact: true })).toBeVisible()
    }
  }
})

test('a link to /help#<section> opens that tab', async ({ page }) => {
  const last = sections[sections.length - 1]
  await page.goto(`${HELP_PATH}#${last.slug}`)

  await expect(tabFor(page, last)).toHaveAttribute('aria-selected', 'true')
})

test('child articles are listed inside their parent', async ({ page }) => {
  const parentSection = sections.find((section) => section.tree.some((node) => node.children.length > 0))
  test.skip(!parentSection, 'No section has child articles')
  if (!parentSection) return
  const parent = parentSection.tree.find((node) => node.children.length > 0)
  if (!parent) return

  await page.goto(`${HELP_PATH}#${parentSection.slug}`)
  const parentItem = page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: parent.article.title, exact: true }),
  })
  for (const child of parent.children) {
    await expect(parentItem.getByRole('link', { name: child.article.title, exact: true })).toBeVisible()
  }
})

test('every article link is in the page, even in hidden tabs', async ({ page }) => {
  await page.goto(HELP_PATH)

  for (const section of sections) {
    for (const article of section.articles) {
      await expect(page.locator(`a[href="/help/${article.slug}"]`)).toHaveCount(1)
    }
  }
})

test('the tabs fit a phone without making the page scroll sideways', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto(HELP_PATH)

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

// One page with a wide widget and one with a wide table. The site hides what sticks out, so there's no sideways scroll.
for (const slug of ['pages/opportunity-details/health-indicators/blockers', 'pages/strategies/build-strategies']) {
  test(`${slug} fits its column on a phone`, async ({ page }) => {
    await page.setViewportSize(PHONE)
    await page.goto(`${HELP_PATH}/${slug}`)
    const overflow = await page.locator('main article').evaluate((article) => {
      const column = article.parentElement
      if (!column) throw new Error('The article has no column')
      return article.getBoundingClientRect().right - column.getBoundingClientRect().right
    })
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

test('an article shows its related links in sidebar boxes, and they lead to articles that link back', async ({ page }) => {
  const pageSlug = 'pages/opportunity-details'
  const groups = await getRelatedHelpArticles(pageSlug)
  expect(groups.length).toBeGreaterThan(0)

  await page.goto(`${HELP_PATH}/${pageSlug}`)
  for (const group of groups) {
    const box = page.getByRole('region', { name: group.title })
    for (const related of group.articles) {
      await expect(box.getByRole('link', { name: related.title, exact: true })).toBeVisible()
    }
  }

  const [first] = groups
  await page.getByRole('region', { name: first.title }).getByRole('link', { name: first.articles[0].title }).click()
  await expect(page).toHaveURL(new RegExp(`/help/${first.articles[0].slug}$`))
  const backLinks = await getRelatedHelpArticles(first.articles[0].slug)
  const pagesBox = backLinks.find((group) => group.articles.some((a) => a.slug === pageSlug))
  expect(pagesBox).toBeDefined()
  if (!pagesBox) return
  await expect(page.getByRole('region', { name: pagesBox.title }).getByRole('link', { name: /Opportunity Details/ })).toBeVisible()
})
