/**
 * Layout and link tests for the opportunity page wireframe on the Opportunity details overview.
 * Text and links come from the same files the widget uses, so editing them doesn't break tests.
 * Update the baselines after an intended visual change with: npm run test:e2e -- --update-snapshots
 */
import { expect, test, type Locator } from '@playwright/test'
import { OpportunityPagePiece } from '../src/lib/demo-data/opportunity-page'
import { getOpportunityPageCopy } from '../src/lib/demo-data/opportunity-page-copy'

const OVERVIEW_PATH = '/help/pages/opportunity-details'
const WIDGET_NAME = 'opportunity-details_wireframe'

const VIEWPORTS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 900 },
} as const

/** How far the widget sticks out past the right edge of the screen, or its content past its own edge. */
async function getHorizontalOverflow(widget: Locator): Promise<number> {
  return widget.evaluate((element) => {
    const pastScreen = element.getBoundingClientRect().right - document.documentElement.clientWidth
    const pastWidget = element.scrollWidth - element.clientWidth
    return Math.max(pastScreen, pastWidget)
  })
}

for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  test(`at ${name} width (${viewport.width}px): lays out without overflow and matches the baseline`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto(OVERVIEW_PATH)
    const widget = page.locator(`[data-interactive-widget="${WIDGET_NAME}"]`)

    await expect(widget).toBeVisible()
    expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
    await expect(widget).toHaveScreenshot(`opportunity-page-${name}.png`)
  })
}

test('draws every piece in its own box, and only pieces with a help page are links', async ({ page }) => {
  const copy = await getOpportunityPageCopy()
  await page.goto(OVERVIEW_PATH)
  const widget = page.locator(`[data-interactive-widget="${WIDGET_NAME}"]`)

  for (const piece of Object.values(OpportunityPagePiece)) {
    const link = copy.pieceLinks[piece]
    const box = widget.locator(`[data-piece="${piece}"]`)
    await expect(box, piece).toBeVisible()
    if (link) {
      await expect(box, piece).toHaveAttribute('href', link.href)
      await expect(box, piece).toHaveAccessibleName(link.label)
    } else {
      await expect(box, piece).toHaveRole('group')
      await expect(box, piece).toHaveAccessibleName(copy.pieceNames[piece])
    }
  }
  // Nothing inside a piece is interactive: the only links and buttons are the linked boxes themselves.
  await expect(widget.getByRole('link')).toHaveCount(Object.keys(copy.pieceLinks).length)
  await expect(widget.getByRole('button')).toHaveCount(0)
})

test('a piece without a help page still highlights on hover', async ({ page }) => {
  await page.goto(OVERVIEW_PATH)
  const box = page.locator(`[data-interactive-widget="${WIDGET_NAME}"] [data-piece="${OpportunityPagePiece.Meta}"]`)
  const background = () => box.evaluate((element) => getComputedStyle(element).backgroundColor)

  const before = await background()
  await box.hover()
  await expect.poll(background).not.toBe(before)
})

test('clicking the Indicators box opens the Health indicators page', async ({ page }) => {
  const copy = await getOpportunityPageCopy()
  const link = copy.pieceLinks[OpportunityPagePiece.Indicators]
  if (!link) throw new Error('opportunity-page.yaml has no pieceLinks.indicators')

  await page.goto(OVERVIEW_PATH)
  await page
    .locator(`[data-interactive-widget="${WIDGET_NAME}"] [data-piece="${OpportunityPagePiece.Indicators}"]`)
    .click()
  await expect(page).toHaveURL(new RegExp(`${link.href}$`))
})

test('the Health indicators breadcrumb links back to this overview', async ({ page }) => {
  const copy = await getOpportunityPageCopy()
  const link = copy.pieceLinks[OpportunityPagePiece.Indicators]
  if (!link) throw new Error('opportunity-page.yaml has no pieceLinks.indicators')

  await page.goto(link.href)
  await expect(
    page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: /opportunity details/i }),
  ).toHaveAttribute('href', OVERVIEW_PATH)
})
