/**
 * Screenshot, layout and interaction tests for the Pipeline page's widgets.
 * Data and text come from the same files the widgets use, so editing them doesn't break tests.
 * Update the baselines after an intended visual change with: npm run test:e2e -- --update-snapshots
 */
import { expect, test, type Locator, type Page } from '@playwright/test'
import { getPipelineViews } from '../src/components/product/pipeline-patterns/cards'
import { APP_LABELS, CARD_TEXT, EMPTY_CARD_TEXT } from '../src/components/product/pipeline-patterns/labels'
import {
  PipelinePatternCardKey,
  PipelinePatternCardLabel,
  PipelinePriorityGroupKey,
} from '../src/lib/demo-data/app-types.generated'
import { fillTemplate } from '../src/lib/demo-data/fill-template'
import { formatCurrency } from '../src/lib/demo-data/format'
import { getPipelinePatternsCopy } from '../src/lib/demo-data/pipeline-patterns-copy'
import { getSamplePipelines } from '../src/lib/demo-data/sample-pipelines'

const PAGE_PATH = '/help/pages/pipeline-patterns'
const CONCEPT_PATH = '/help/concepts/pipeline-patterns'
const SALES_CYCLE_PATH = '/help/concepts/sales-cycle'
/** How long to give the text to follow the slider before moving the slider again. */
const SLIDER_RETRY_MS = 500

/** Either side of the point where cards sit side by side, plus a phone. */
const VIEWPORTS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 900 },
} as const

/** Each pattern's article and the widget in it. */
const CARD_PAGES: Record<PipelinePatternCardKey, { slug: string; widget: string }> = {
  [PipelinePatternCardKey.Stalled]: { slug: 'stalled', widget: 'pipeline-patterns_decaying_stalled' },
  [PipelinePatternCardKey.Slipping]: { slug: 'slipping', widget: 'pipeline-patterns_decaying_slipping' },
  [PipelinePatternCardKey.Zombie]: { slug: 'zombie', widget: 'pipeline-patterns_decaying_zombie' },
  [PipelinePatternCardKey.GoneSilent]: { slug: 'gone-silent', widget: 'pipeline-patterns_decaying_gone-silent' },
  [PipelinePatternCardKey.PushedIn]: { slug: 'pushed-in', widget: 'pipeline-patterns_decaying_pushed-in' },
  [PipelinePatternCardKey.PastCloseDate]: {
    slug: 'past-close-date',
    widget: 'pipeline-patterns_bad-crm-hygiene_past-close-date',
  },
  [PipelinePatternCardKey.MissingCloseAmount]: {
    slug: 'missing-close-amount',
    widget: 'pipeline-patterns_bad-crm-hygiene_missing-close-amount',
  },
  [PipelinePatternCardKey.HollowQualification]: {
    slug: 'hollow-qualification',
    widget: 'pipeline-patterns_execution-risk_hollow-qualification',
  },
  [PipelinePatternCardKey.NextStepMissing]: {
    slug: 'next-step-missing',
    widget: 'pipeline-patterns_execution-risk_next-step-missing',
  },
  [PipelinePatternCardKey.StakeholderEngagement]: {
    slug: 'thin-stakeholder-engagement',
    widget: 'pipeline-patterns_execution-risk_thin-stakeholder-engagement',
  },
}

async function loadExpectations() {
  const [sample, copy] = await Promise.all([getSamplePipelines(), getPipelinePatternsCopy()])
  const [newBusiness, renewals] = getPipelineViews(sample, copy)
  return { sample, copy, newBusiness: newBusiness!, renewals: renewals! }
}

const getWidget = (page: Page, name: string) => page.locator(`[data-interactive-widget="${name}"]`)
const getArrow = (widget: Locator, key: PipelinePatternCardKey) =>
  widget.getByRole('button', { name: APP_LABELS.openPattern(PipelinePatternCardLabel[key]) })
const getGroup = (widget: Locator, key: PipelinePriorityGroupKey) =>
  widget.getByRole('button', { name: new RegExp(`^${APP_LABELS.groups[key]} `) })
const getTitle = (widget: Locator, key: PipelinePatternCardKey) =>
  widget.getByRole('heading', { name: PipelinePatternCardLabel[key], exact: true })

/** How far the widget sticks out past the right edge of the screen, or its content past its own edge. */
async function getHorizontalOverflow(widget: Locator): Promise<number> {
  return widget.evaluate((element) => {
    const pastScreen = element.getBoundingClientRect().right - document.documentElement.clientWidth
    const pastWidget = element.scrollWidth - element.clientWidth
    return Math.max(pastScreen, pastWidget)
  })
}

/** Chart labels that stick out of their drawing, which cuts them off without making the page any wider. */
async function getCutOffLabels(widget: Locator): Promise<string[]> {
  return widget.locator('svg text').evaluateAll((labels) =>
    labels
      .filter((label) => {
        const box = label.getBoundingClientRect()
        const drawing = label.closest('svg')!.getBoundingClientRect()
        return (
          box.left < drawing.left || box.right > drawing.right || box.top < drawing.top || box.bottom > drawing.bottom
        )
      })
      .map((label) => label.textContent ?? ''),
  )
}

/** The wireframe's boxes whose content sticks out of them. */
async function getOverflowingBoxes(widget: Locator): Promise<(string | undefined)[]> {
  return widget
    .locator('[data-piece]')
    .evaluateAll((boxes) =>
      boxes.filter((box) => box.scrollWidth > box.clientWidth).map((box) => (box as HTMLElement).dataset.piece),
    )
}

for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(`at ${name} width (${viewport.width}px)`, () => {
    test.use({ viewport, hasTouch: name === 'phone' })

    test('lays out the wireframe without overflow', async ({ page }) => {
      await page.goto(PAGE_PATH)
      const widget = getWidget(page, 'pipeline-patterns_wireframe')
      expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
      expect(await getOverflowingBoxes(widget)).toEqual([])
      expect(await getCutOffLabels(widget)).toEqual([])
      await expect(widget).toHaveScreenshot(`wireframe-${name}.png`)
    })

    test('lays out every group and a list of deals without overflow', async ({ page }) => {
      await page.goto(CONCEPT_PATH)
      const widget = getWidget(page, 'pipeline-patterns_all-groups')
      await getGroup(widget, PipelinePriorityGroupKey.BadCrmHygiene).click()
      await getGroup(widget, PipelinePriorityGroupKey.ExecutionRisk).click()
      expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
      await expect(widget).toHaveScreenshot(`pipeline-patterns-${name}.png`)

      await getArrow(widget, PipelinePatternCardKey.Stalled).click()
      await expect(getTitle(widget, PipelinePatternCardKey.Stalled)).toBeFocused()
      expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
      await expect(widget).toHaveScreenshot(`pipeline-patterns-${name}-stalled.png`)
    })

    test('lays out one card with its deals without overflow', async ({ page }) => {
      const { slug, widget: widgetName } = CARD_PAGES[PipelinePatternCardKey.HollowQualification]
      await page.goto(`${PAGE_PATH}/${slug}`)
      const widget = getWidget(page, widgetName)
      expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
      expect(await getCutOffLabels(widget)).toEqual([])
      await expect(widget).toHaveScreenshot(`pattern-card-${name}.png`)

      await getArrow(widget, PipelinePatternCardKey.HollowQualification).click()
      expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
      await expect(widget).toHaveScreenshot(`pattern-card-${name}-open.png`)
    })
  })
}

test('every pattern in the wireframe is one link to its own help page', async ({ page }) => {
  const { copy } = await loadExpectations()
  await page.goto(PAGE_PATH)
  const widget = getWidget(page, 'pipeline-patterns_wireframe')

  for (const key of Object.values(PipelinePatternCardKey)) {
    const box = widget.locator(`[data-piece="${key}"]`)
    await expect(box).toHaveAttribute('href', `${PAGE_PATH}/${CARD_PAGES[key].slug}`)
    await expect(box).toHaveAccessibleName(
      fillTemplate(copy.wireframe.linkLabel, { pattern: PipelinePatternCardLabel[key] }),
    )
  }
  // Nothing inside a box is interactive: the only links are the boxes themselves.
  await expect(widget.getByRole('link')).toHaveCount(Object.values(PipelinePatternCardKey).length)
  await expect(widget.getByRole('button')).toHaveCount(0)

  await widget.locator(`[data-piece="${PipelinePatternCardKey.Zombie}"]`).click()
  await expect(page).toHaveURL(new RegExp(`${PAGE_PATH}/zombie$`))
  await expect(getWidget(page, CARD_PAGES[PipelinePatternCardKey.Zombie].widget)).toBeVisible()
})

test.describe('on a touch screen', () => {
  test.use({ viewport: VIEWPORTS.phone, hasTouch: true })

  test('tapping the page header, which has no help page of its own, explains it', async ({ page }) => {
    const { copy } = await loadExpectations()
    await page.goto(PAGE_PATH)
    await getWidget(page, 'pipeline-patterns_wireframe').locator('[data-piece="header"]').tap()
    await expect(page.getByRole('tooltip')).toContainText(copy.wireframe.headerDescription)
  })
})

test('hovering a pattern in the wireframe explains it with the text from the app', async ({ page }) => {
  await page.goto(PAGE_PATH)
  const widget = getWidget(page, 'pipeline-patterns_wireframe')
  for (const key of Object.values(PipelinePatternCardKey)) {
    await widget.locator(`[data-piece="${key}"]`).hover()
    await expect(page.getByRole('tooltip').filter({ hasText: CARD_TEXT[key].info })).toBeVisible()
  }
})

test('starts with Decaying open, and several groups can be open at once', async ({ page }) => {
  await page.goto(CONCEPT_PATH)
  const widget = getWidget(page, 'pipeline-patterns_all-groups')
  const decaying = getGroup(widget, PipelinePriorityGroupKey.Decaying)
  const hygiene = getGroup(widget, PipelinePriorityGroupKey.BadCrmHygiene)
  await expect(decaying).toHaveAttribute('aria-expanded', 'true')
  await expect(hygiene).toHaveAttribute('aria-expanded', 'false')

  await hygiene.click()
  await expect(decaying).toHaveAttribute('aria-expanded', 'true')
  await expect(getArrow(widget, PipelinePatternCardKey.PastCloseDate)).toBeVisible()

  await decaying.click()
  await expect(getArrow(widget, PipelinePatternCardKey.Stalled)).toHaveCount(0)
})

test('a card opens its deals, and the breadcrumb goes back to its arrow', async ({ page }) => {
  const { newBusiness } = await loadExpectations()
  await page.goto(CONCEPT_PATH)
  const widget = getWidget(page, 'pipeline-patterns_all-groups')
  const arrow = getArrow(widget, PipelinePatternCardKey.Zombie)

  await arrow.click()
  await expect(getTitle(widget, PipelinePatternCardKey.Zombie)).toBeFocused()
  await expect(widget.getByRole('listitem')).toHaveCount(newBusiness.cards[PipelinePatternCardKey.Zombie].deals.length)

  await widget.getByRole('button', { name: APP_LABELS.pipeline, exact: true }).click()
  await expect(arrow).toBeFocused()
})

test('the + button chooses the numbers beside a group, and the choice survives opening a card', async ({ page }) => {
  const { newBusiness } = await loadExpectations()
  await page.goto(CONCEPT_PATH)
  const widget = getWidget(page, 'pipeline-patterns_all-groups')
  const average = widget.getByText(formatCurrency(newBusiness.groups[0]!.totals.averageValue), { exact: true })
  await expect(average).toHaveCount(0)

  await widget.getByRole('button', { name: APP_LABELS.addMetric }).first().click()
  await page.getByRole('checkbox', { name: APP_LABELS.averageValue }).check()
  await expect(average).toBeVisible()
  await page.keyboard.press('Escape')

  await getArrow(widget, PipelinePatternCardKey.Stalled).click()
  await widget.getByRole('button', { name: APP_LABELS.pipeline, exact: true }).click()
  await expect(average).toBeVisible()
})

for (const key of Object.values(PipelinePatternCardKey)) {
  test(`the ${PipelinePatternCardLabel[key]} article shows its own card in both pipelines`, async ({ page }) => {
    const { newBusiness, renewals } = await loadExpectations()
    const { slug, widget: widgetName } = CARD_PAGES[key]
    await page.goto(`${PAGE_PATH}/${slug}`)
    const widget = getWidget(page, widgetName)

    await getArrow(widget, key).click()
    await expect(getTitle(widget, key)).toBeFocused()
    for (const deal of newBusiness.cards[key].deals) await expect(widget.getByText(deal.name)).toBeVisible()

    await widget.getByRole('button', { name: renewals.name, exact: true }).click()
    const deals = renewals.cards[key].deals
    for (const deal of deals) await expect(widget.getByText(deal.name)).toBeVisible()
    await expect(widget.getByText(EMPTY_CARD_TEXT[key].title, { exact: true })).toHaveCount(deals.length ? 0 : 1)
  })
}

test('the sales cycle slider moves the time limits', async ({ page }) => {
  const { sample, copy } = await loadExpectations()
  await page.goto(SALES_CYCLE_PATH)
  const widget = getWidget(page, 'pipeline-patterns_sales-cycle-windows')
  const slider = widget.getByRole('slider', { name: copy.salesCycle.sliderLabel })
  const initialDays = String(sample.pipelines[0]!.average_sales_cycle_days)
  await expect(slider).toHaveValue(initialDays)

  // On a slow computer the slider is there before React is listening, and the move is lost. So move it until the text
  // follows, from its first value each time, because setting the same value twice isn't a change.
  await expect(async () => {
    await slider.fill(initialDays)
    await slider.fill('120')
    const recentActivity = fillTemplate(copy.salesCycle.limits.recentActivity.text, { days: 30 })
    await expect(widget.getByText(recentActivity)).toBeVisible({ timeout: SLIDER_RETRY_MS })
  }).toPass()
  await expect(widget.getByText(fillTemplate(copy.salesCycle.limits.zombie.text, { days: 60 }))).toBeVisible()
})
