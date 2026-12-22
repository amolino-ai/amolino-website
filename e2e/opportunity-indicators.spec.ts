/**
 * Screenshot, layout and interaction tests for the opportunity Indicators widget.
 * Data and text come from the same files the widget uses, so editing them doesn't break tests.
 * Update the baselines after an intended visual change with: npm run test:e2e -- --update-snapshots
 */
import { expect, test, type Locator, type Page } from '@playwright/test'
import { APP_LABELS, INDICATOR_ORDER, IndicatorKey } from '../src/components/product/opportunity-indicators/labels'
import {
  getHealthChartPoints,
  getIndicatorOpportunities,
  HealthPeriod,
  type IndicatorOpportunity,
} from '../src/lib/demo-data/opportunity-indicators'
import { getOpportunityIndicatorsCopy } from '../src/lib/demo-data/opportunity-indicators-copy'
import { getSampleCompany } from '../src/lib/demo-data/sample-company'

const ARTICLE_PATH = '/help/pages/opportunity-details/health-indicators'
const WIDGET_NAME = 'opportunity-details_health-indicators'

/** Either side of the point where the details move beside the rows, plus a phone. */
const VIEWPORTS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 900 },
} as const

async function loadExpectations() {
  const [company, copy] = await Promise.all([getSampleCompany(), getOpportunityIndicatorsCopy()])
  const opportunities = getIndicatorOpportunities(
    company,
    copy.opportunities.map((option) => option.id),
  )
  return { company, copy, opportunities }
}

function getWidget(page: Page) {
  return page.locator(`[data-interactive-widget="${WIDGET_NAME}"]`)
}

function getRow(widget: Locator, key: IndicatorKey) {
  return widget.getByRole('button', { name: APP_LABELS.openDetails(APP_LABELS.indicators[key]) })
}

function getPanelTitle(widget: Locator, key: IndicatorKey) {
  return widget.getByRole('heading', { name: APP_LABELS.indicators[key], exact: true })
}

/** How far the widget sticks out past the right edge of the screen, or its content past its own edge. */
async function getHorizontalOverflow(widget: Locator): Promise<number> {
  return widget.evaluate((element) => {
    const pastScreen = element.getBoundingClientRect().right - document.documentElement.clientWidth
    const pastWidget = element.scrollWidth - element.clientWidth
    return Math.max(pastScreen, pastWidget)
  })
}

async function selectOpportunity(widget: Locator, label: string) {
  await widget.getByRole('button', { name: label, exact: true }).click()
}

for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(`at ${name} width (${viewport.width}px)`, () => {
    test.use({ viewport, hasTouch: name === 'phone' })

    test('starts with Health open (open="health"), and lays out without overflow open and closed', async ({ page }) => {
      const { copy, opportunities } = await loadExpectations()
      await page.goto(ARTICLE_PATH)
      const widget = getWidget(page)

      await expect(widget).toBeVisible()
      await expect(widget).toContainText(opportunities[0]!.displayName)
      await expect(getPanelTitle(widget, IndicatorKey.Health)).toBeVisible()
      expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
      await expect(widget).toHaveScreenshot(`indicators-${name}-health.png`)

      await widget.getByRole('button', { name: copy.closePanel }).click()
      await expect(getRow(widget, IndicatorKey.Health)).toBeVisible()
      await expect(getPanelTitle(widget, IndicatorKey.Health)).toBeHidden()
      expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
      await expect(widget).toHaveScreenshot(`indicators-${name}.png`)
    })
  })
}

test.describe('interaction', () => {
  test.use({ viewport: VIEWPORTS.desktop })

  test('each indicator row opens its own details next to the rows', async ({ page }) => {
    await page.goto(ARTICLE_PATH)
    const widget = getWidget(page)

    for (const key of INDICATOR_ORDER) {
      await getRow(widget, key).click()
      await expect(getPanelTitle(widget, key)).toBeVisible()
      await expect(getRow(widget, key)).toHaveAttribute('aria-pressed', 'true')
    }
    await expect(getRow(widget, IndicatorKey.Health)).toBeVisible()
  })

  test('the switcher shows each close-date banner', async ({ page }) => {
    const { copy, opportunities } = await loadExpectations()
    await page.goto(ARTICLE_PATH)
    const widget = getWidget(page)
    await getRow(widget, IndicatorKey.Health).click()

    for (const [index, option] of copy.opportunities.entries()) {
      const opportunity = opportunities[index]!
      await selectOpportunity(widget, option.label)
      await expect(widget).toContainText(opportunity.displayName)
      await expect(widget).toContainText(APP_LABELS.banner[opportunity.banner.kind])
    }
    const kinds = new Set(opportunities.map((o) => o.banner.kind))
    expect(kinds.size).toBe(Object.keys(APP_LABELS.banner).length)
  })

  test('the period tabs change which history points the chart shows', async ({ page }) => {
    const { company, opportunities } = await loadExpectations()
    const opportunity = opportunities[0]!
    await page.goto(ARTICLE_PATH)
    const widget = getWidget(page)
    await getRow(widget, IndicatorKey.Health).click()

    for (const period of [HealthPeriod.Week, HealthPeriod.SixMonths, HealthPeriod.All]) {
      await widget.getByRole('button', { name: APP_LABELS.periods[period], exact: true }).click()
      const expected = getHealthChartPoints(opportunity.healthHistory, period, company.as_of)
      await expect(widget.locator('table tbody tr')).toHaveCount(expected.length)
    }
  })

  test('the ⚡ button opens Suggested actions, and Esc closes it', async ({ page }) => {
    const { copy, opportunities } = await loadExpectations()
    const index = opportunities.findIndex((o) => o.reasons.some((r) => r.action))
    const reason = opportunities[index]!.reasons.find((r) => r.action)!
    await page.goto(ARTICLE_PATH)
    const widget = getWidget(page)
    await selectOpportunity(widget, copy.opportunities[index]!.label)
    await getRow(widget, IndicatorKey.Health).click()

    const opener = widget.getByRole('button', { name: APP_LABELS.openSuggestedAction }).first()
    await opener.click()
    const dialog = widget.getByRole('dialog', { name: APP_LABELS.suggestedActions })
    await expect(dialog).toContainText(reason.action!)
    await expect(widget).toHaveScreenshot('indicators-desktop-suggested-actions.png')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
  })

  test('Activity switches between all activities and highlights', async ({ page }) => {
    const { opportunities } = await loadExpectations()
    const opportunity: IndicatorOpportunity = opportunities[0]!
    await page.goto(ARTICLE_PATH)
    const widget = getWidget(page)
    await getRow(widget, IndicatorKey.Activity).click()

    await expect(widget).toContainText(opportunity.timeline[0]!.summary!)
    await widget.getByRole('button', { name: APP_LABELS.highlights }).click()
    await expect(widget).toContainText(opportunity.highlights[0]!.detail)
    await expect(widget).not.toContainText(opportunity.timeline[0]!.summary!)
    await widget.getByRole('button', { name: APP_LABELS.allActivities }).click()
    await expect(widget).toContainText(opportunity.timeline[0]!.summary!)
  })

  test('the section header collapses and expands the rows', async ({ page }) => {
    await page.goto(ARTICLE_PATH)
    const widget = getWidget(page)
    const header = widget.getByRole('button', { name: APP_LABELS.sectionTitle })

    await header.click()
    await expect(getRow(widget, IndicatorKey.Health)).toBeHidden()
    await header.click()
    await expect(getRow(widget, IndicatorKey.Health)).toBeVisible()
  })
})

test('phone: details replace the rows, and the breadcrumb goes back', async ({ browser }) => {
  const { opportunities } = await loadExpectations()
  const context = await browser.newContext({ viewport: VIEWPORTS.phone, hasTouch: true })
  const page = await context.newPage()
  await page.goto(ARTICLE_PATH)
  const widget = getWidget(page)
  const back = widget.getByRole('button', { name: opportunities[0]!.displayName })

  // The article starts the widget with Health open, which on a phone takes the rows' place.
  await expect(getPanelTitle(widget, IndicatorKey.Health)).toBeVisible()
  await expect(getRow(widget, IndicatorKey.Blockers)).toBeHidden()
  await back.tap()

  await getRow(widget, IndicatorKey.Blockers).tap()
  await expect(getPanelTitle(widget, IndicatorKey.Blockers)).toBeVisible()
  await expect(getRow(widget, IndicatorKey.Health)).toBeHidden()

  await back.tap()
  await expect(getRow(widget, IndicatorKey.Health)).toBeVisible()
  await expect(getRow(widget, IndicatorKey.Blockers)).toBeFocused()
  await context.close()
})
