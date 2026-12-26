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
const HTTP_STATUS_OK = 200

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

test('draws every piece in its own box, and each box is a link to its help page', async ({ page }) => {
  const copy = await getOpportunityPageCopy()
  await page.goto(OVERVIEW_PATH)
  const widget = page.locator(`[data-interactive-widget="${WIDGET_NAME}"]`)

  for (const piece of Object.values(OpportunityPagePiece)) {
    const link = copy.pieceLinks[piece]
    const box = widget.locator(`[data-piece="${piece}"]`)
    await expect(box, piece).toBeVisible()
    await expect(box, piece).toHaveAttribute('href', link.href)
    await expect(box, piece).toHaveAccessibleName(link.label)
  }
  // Nothing inside a piece is interactive: the only links and buttons are the linked boxes themselves.
  await expect(widget.getByRole('link')).toHaveCount(Object.keys(copy.pieceLinks).length)
  await expect(widget.getByRole('button')).toHaveCount(0)
})

test('every box opens a help page that exists', async ({ request }) => {
  const { pieceLinks } = await getOpportunityPageCopy()
  const statuses = await Promise.all(
    Object.values(pieceLinks).map(async ({ href }) => [href, (await request.get(href)).status()] as const),
  )
  expect(statuses.filter(([, status]) => status !== HTTP_STATUS_OK)).toEqual([])
})

test('hovering a piece highlights it, lifts it and explains what it is', async ({ page }) => {
  const copy = await getOpportunityPageCopy()
  await page.goto(OVERVIEW_PATH)
  const widget = page.locator(`[data-interactive-widget="${WIDGET_NAME}"]`)

  for (const piece of Object.values(OpportunityPagePiece)) {
    const box = widget.locator(`[data-piece="${piece}"]`)
    await box.scrollIntoViewIfNeeded()
    const background = () => box.evaluate((element) => getComputedStyle(element).backgroundColor)
    const top = async () => (await box.boundingBox())!.y
    const before = { background: await background(), top: await top() }

    await box.hover()
    await expect(page.getByRole('tooltip'), piece).toContainText(copy.pieceDescriptions[piece])
    await expect.poll(background, piece).not.toBe(before.background)
    await expect.poll(top, piece).toBeLessThan(before.top)

    await page.mouse.move(0, 0)
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  }
})

test('a lifted piece stays lifted with the pointer on its bottom edge', async ({ page }) => {
  await page.goto(OVERVIEW_PATH)
  const box = page.locator(`[data-interactive-widget="${WIDGET_NAME}"] [data-piece="${OpportunityPagePiece.Meta}"]`)
  await box.scrollIntoViewIfNeeded()
  const { x, y, width, height } = (await box.boundingBox())!
  await page.mouse.move(x + width / 2, y + height - 1)
  // Each frame for longer than the lift takes: a box that flickers drops back to where it started.
  const isHovered = await box.evaluate(async (element) => {
    const frames: boolean[] = []
    for (let frame = 0; frame < 60; frame++) {
      await new Promise(requestAnimationFrame)
      frames.push(element.matches(':hover'))
    }
    return frames.slice(1)
  })
  expect(isHovered.every(Boolean)).toBe(true)
  await expect.poll(async () => (await box.boundingBox())!.y).toBeLessThan(y)
})

test('keyboard focus on a linked piece explains it too', async ({ page }) => {
  const copy = await getOpportunityPageCopy()
  await page.goto(OVERVIEW_PATH)
  const box = page.locator(
    `[data-interactive-widget="${WIDGET_NAME}"] [data-piece="${OpportunityPagePiece.Indicators}"]`,
  )
  // Arrive with the keyboard, because a tooltip only opens for focus that the browser would outline.
  await box.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(box).toBeFocused()
  // Wait for this box's explanation first: until it opens, the previous box's can be the only one showing.
  const explanation = page
    .getByRole('tooltip')
    .filter({ hasText: copy.pieceDescriptions[OpportunityPagePiece.Indicators] })
  await expect(explanation).toBeVisible()
  await expect(page.getByRole('tooltip')).toHaveCount(1)
  await expect(explanation).toBeVisible()
})

test('clicking the Indicators box opens the Health indicators page', async ({ page }) => {
  const copy = await getOpportunityPageCopy()
  const link = copy.pieceLinks[OpportunityPagePiece.Indicators]

  await page.goto(OVERVIEW_PATH)
  await page
    .locator(`[data-interactive-widget="${WIDGET_NAME}"] [data-piece="${OpportunityPagePiece.Indicators}"]`)
    .click()
  await expect(page).toHaveURL(new RegExp(`${link.href}$`))
})

test('the Health indicators breadcrumb links back to this overview', async ({ page }) => {
  const copy = await getOpportunityPageCopy()
  const link = copy.pieceLinks[OpportunityPagePiece.Indicators]

  await page.goto(link.href)
  await expect(
    page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: /opportunity details/i }),
  ).toHaveAttribute('href', OVERVIEW_PATH)
})
