/**
 * Screenshot, layout and interaction tests for the widgets on "Estimate when an opportunity will close": Core
 * properties with its Close date history, the Indicators widget started on Health, and the close date evidence
 * explainer. Data and text come from the same files the widgets use, so editing them doesn't break tests.
 * Update the baselines after an intended visual change with: npm run test:e2e -- --update-snapshots
 */
import { expect, test, type Locator, type Page } from '@playwright/test'
import { CORE_PROPERTIES_LABELS as LABELS } from '../src/components/product/core-properties/labels'
import { APP_LABELS, IndicatorKey } from '../src/components/product/opportunity-indicators/labels'
import {
  CRM_LABELS,
  DataSource,
  getCloseDateStats,
  getCorePropertiesOpportunities,
} from '../src/lib/demo-data/core-properties'
import { getCorePropertiesCopy } from '../src/lib/demo-data/core-properties-copy'
import { getExplainer } from '../src/lib/demo-data/explainer-copy'
import { formatDate } from '../src/lib/demo-data/format'
import { getSampleCompany } from '../src/lib/demo-data/sample-company'

const ARTICLE_PATH = '/help/how-do-i/estimate-when-an-opportunity-will-close'

/** Either side of the point where details move beside the list, plus a phone. */
const VIEWPORTS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 900 },
} as const

async function loadExpectations() {
  const [company, copy, explainer] = await Promise.all([
    getSampleCompany(),
    getCorePropertiesCopy(),
    getExplainer('close-date-evidence'),
  ])
  const opportunities = getCorePropertiesOpportunities(
    company,
    copy.opportunities.map((option) => option.id),
  )
  return { company, copy, explainer, opportunities, crmLabel: CRM_LABELS[company.crm] }
}

/** The article shows Core properties twice: closed, then with the history open. */
function getCoreProperties(page: Page, index: 0 | 1) {
  return page.locator('[data-interactive-widget="opportunity-details_core-properties"]').nth(index)
}

function getHistoryTitle(widget: Locator) {
  return widget.getByRole('heading', { name: LABELS.panelTitle })
}

/** How far the widget sticks out past the right edge of the screen, or its content past its own edge. */
async function getHorizontalOverflow(widget: Locator): Promise<number> {
  return widget.evaluate((element) => {
    const pastScreen = element.getBoundingClientRect().right - document.documentElement.clientWidth
    const pastWidget = element.scrollWidth - element.clientWidth
    return Math.max(pastScreen, pastWidget)
  })
}

for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(`at ${name} width (${viewport.width}px)`, () => {
    test.use({ viewport, hasTouch: name === 'phone' })

    test('lays out every widget without overflow, matching the baselines', async ({ page }) => {
      const { explainer } = await loadExpectations()
      await page.goto(ARTICLE_PATH)
      const widgets = page.locator('[data-interactive-widget]')
      await expect(widgets).toHaveCount(4)
      for (const widget of await widgets.all()) {
        expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
      }

      await expect(getCoreProperties(page, 0)).toHaveScreenshot(`core-properties-${name}.png`)
      await expect(getCoreProperties(page, 1)).toHaveScreenshot(`core-properties-${name}-history.png`)

      const explainerWidget = page.locator(
        '[data-interactive-widget="opportunity-details_core-properties_close-date-evidence"]',
      )
      await explainerWidget.getByRole('button', { name: explainer.items[0].text }).click()
      expect(await getHorizontalOverflow(explainerWidget)).toBeLessThanOrEqual(0)
      await expect(explainerWidget).toHaveScreenshot(`close-date-evidence-${name}.png`)
    })
  })
}

test('the tabs switch between Amolino and the CRM, and the close date opens its history', async ({ page }) => {
  const { opportunities, crmLabel } = await loadExpectations()
  // The first deal's dates differ between Amolino and the CRM.
  const deal = opportunities[0]!
  await page.goto(ARTICLE_PATH)
  const widget = getCoreProperties(page, 0)

  const amolinoDate = formatDate(deal.sources[DataSource.Amolino].closeDate, 'mediumDate')
  const crmDate = formatDate(deal.sources[DataSource.CRM].closeDate, 'mediumDate')
  await expect(widget.getByRole('button', { name: `${LABELS.viewCloseDateHistory}: ${amolinoDate}` })).toBeVisible()
  await widget.getByRole('tab', { name: crmLabel }).click()
  await expect(widget.getByRole('tab', { name: crmLabel })).toHaveAttribute('aria-selected', 'true')
  const closeDate = widget.getByRole('button', { name: `${LABELS.viewCloseDateHistory}: ${crmDate}` })
  await expect(closeDate).toBeVisible()

  await expect(getHistoryTitle(widget)).toHaveCount(0)
  await closeDate.click()
  await expect(getHistoryTitle(widget)).toBeVisible()
  await expect(getHistoryTitle(widget)).toBeFocused()
  // The history opens on the tab's source: the CRM's history has no reasons.
  const log = widget.getByRole('list', { name: LABELS.revisionLog })
  await expect(log.getByRole('listitem')).toHaveCount(deal.sources[DataSource.CRM].closeDateHistory.length)
  await expect(log).toContainText(LABELS.crmInitial)

  await widget.getByRole('button', { name: 'Close details' }).click()
  await expect(getHistoryTitle(widget)).toHaveCount(0)
  await expect(closeDate).toBeFocused()
})

test('the history shows the stats, revision reasons and trend line for each source', async ({ page }) => {
  const { opportunities, crmLabel } = await loadExpectations()
  const deal = opportunities[0]!
  await page.goto(ARTICLE_PATH)
  const widget = getCoreProperties(page, 1)
  await expect(getHistoryTitle(widget)).toBeVisible()

  const amolino = deal.sources[DataSource.Amolino]
  const stats = getCloseDateStats(amolino.closeDateHistory)
  await expect(widget).toContainText(`${LABELS.originalClose}${formatDate(stats.originalClose, 'mediumDate')}`)
  await expect(widget).toContainText(`${LABELS.revisions}${stats.revisions}`)
  for (const change of amolino.closeDateHistory) await expect(widget).toContainText(change.reason!)

  await expect(widget.locator('[data-trend-line]')).toHaveCount(0)
  await widget.getByRole('checkbox', { name: LABELS.trendLine }).check()
  await expect(widget.locator('[data-trend-line]')).toHaveCount(1)

  await widget.getByRole('button', { name: crmLabel, exact: true }).click()
  const crmStats = getCloseDateStats(deal.sources[DataSource.CRM].closeDateHistory)
  await expect(widget).toContainText(`${LABELS.originalClose}${formatDate(crmStats.originalClose, 'mediumDate')}`)
  // The panel's switch and the card's tabs show the same source.
  await expect(widget.getByRole('tab', { name: crmLabel })).toHaveAttribute('aria-selected', 'true')
})

test('pointing at a change on the chart shows when it was made and the date it set', async ({ page }) => {
  const { opportunities } = await loadExpectations()
  const deal = opportunities[2]!
  await page.goto(ARTICLE_PATH)
  const widget = getCoreProperties(page, 1)
  await widget.getByRole('button', { name: (await getCorePropertiesCopy()).opportunities[2].label }).click()

  const pushed = deal.sources[DataSource.Amolino].closeDateHistory[1]!
  await widget
    .getByRole('button', { name: new RegExp(`^${LABELS.directions['pushed-out']}, `) })
    .first()
    .hover()
  const tooltip = widget.getByRole('tooltip')
  await expect(tooltip).toContainText(`${LABELS.updatedOn} ${formatDate(pushed.changedAt, 'mediumDate')}`)
  await expect(tooltip).toContainText(formatDate(pushed.closeDate, 'mediumDate'))
})

test('open="health" starts the Indicators widget with Health open', async ({ page }) => {
  await page.goto(ARTICLE_PATH)
  const widget = page.locator('[data-interactive-widget="opportunity-details_health-indicators"]')
  await expect(
    widget.getByRole('heading', { name: APP_LABELS.indicators[IndicatorKey.Health], exact: true }),
  ).toBeVisible()
})

test('each message in the explainer opens its verdict', async ({ page }) => {
  const { explainer } = await loadExpectations()
  await page.goto(ARTICLE_PATH)
  const widget = page.locator('[data-interactive-widget="opportunity-details_core-properties_close-date-evidence"]')
  await expect(widget).toContainText(explainer.emptyText)
  for (const item of explainer.items) {
    await widget.getByRole('button', { name: item.text }).click()
    await expect(widget.getByRole('heading', { name: item.verdict.label })).toBeVisible()
    await expect(widget).toContainText(item.explanation)
  }
})
