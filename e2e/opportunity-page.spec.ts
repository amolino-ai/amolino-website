/**
 * Layout and link tests for the opportunity page wireframe on the Opportunity details overview.
 * Text and links come from the same files the widget uses, so editing them doesn't break tests.
 * Update the baselines after an intended visual change with: npm run test:e2e -- --update-snapshots
 */
import { expect, test, type Locator } from '@playwright/test'
import { APP_LABELS, INDICATOR_ORDER } from '../src/components/product/opportunity-indicators/labels'
import { OpportunityPageSection } from '../src/lib/demo-data/opportunity-page'
import { getOpportunityPageCopy } from '../src/lib/demo-data/opportunity-page-copy'

const OVERVIEW_PATH = '/help/pages/opportunity-details'
const WIDGET_NAME = 'opportunity-page'
/** The overview, then each column on its own, in the order the article shows them. */
const WIDGET_NAMES = [WIDGET_NAME, 'opportunity-page-details', 'opportunity-page-feed', 'opportunity-page-playbook']

const VIEWPORTS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 900 },
} as const

async function getIndicatorsLink() {
  const copy = await getOpportunityPageCopy()
  const link = copy.sectionLinks[OpportunityPageSection.Indicators]
  if (!link) throw new Error('opportunity-page.yaml has no sectionLinks.indicators')
  return link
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
  test(`at ${name} width (${viewport.width}px): every wireframe lays out without overflow and matches its baseline`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto(OVERVIEW_PATH)

    for (const widgetName of WIDGET_NAMES) {
      const widget = page.locator(`[data-interactive-widget="${widgetName}"]`)
      await expect(widget).toBeVisible()
      expect(await getHorizontalOverflow(widget), widgetName).toBeLessThanOrEqual(0)
      // The single columns look the same at every width they fit, so one baseline each is enough.
      if (widgetName === WIDGET_NAME || name === 'desktop') {
        await expect(widget).toHaveScreenshot(`${widgetName}-${name}.png`)
      }
    }
  })
}

test('in the overview and the Details column, each Indicators row links to its own heading on the Health indicators page', async ({
  page,
}) => {
  const link = await getIndicatorsLink()
  await page.goto(OVERVIEW_PATH)

  for (const widgetName of [WIDGET_NAME, 'opportunity-page-details']) {
    const widget = page.locator(`[data-interactive-widget="${widgetName}"]`)
    for (const key of INDICATOR_ORDER) {
      await expect(widget.getByRole('link', { name: new RegExp(`^${APP_LABELS.indicators[key]}`) })).toHaveAttribute(
        'href',
        `${link.href}#${key}`,
      )
    }
    await expect(widget.getByRole('link', { name: link.label })).toHaveAttribute('href', link.href)
  }

  await page.goto(link.href)
  for (const key of INDICATOR_ORDER) {
    await expect(page.locator(`h2#${key}`)).toHaveText(APP_LABELS.indicators[key])
  }
})

test('clicking the Health row opens the Health section of the Health indicators page', async ({ page }) => {
  const link = await getIndicatorsLink()
  await page.goto(OVERVIEW_PATH)
  await page
    .locator(`[data-interactive-widget="${WIDGET_NAME}"]`)
    .getByRole('link', { name: new RegExp(`^${APP_LABELS.indicators.health}`) })
    .click()

  await expect(page).toHaveURL(new RegExp(`${link.href}#health$`))
  await expect(page.locator('h2#health')).toBeInViewport()
})

test('the Health indicators breadcrumb links back to this overview', async ({ page }) => {
  const link = await getIndicatorsLink()
  await page.goto(link.href)
  await expect(
    page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: /opportunity details/i }),
  ).toHaveAttribute('href', OVERVIEW_PATH)
})
