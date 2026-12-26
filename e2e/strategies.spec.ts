/**
 * Screenshot, layout and interaction tests for the strategies and action plan widgets.
 * Data and text come from the same files the widgets use, so editing them doesn't break tests.
 * Update the baselines after an intended visual change with: npm run test:e2e -- --update-snapshots
 */
import { expect, test, type Locator, type Page } from '@playwright/test'
import { APP_LABELS } from '../src/components/product/strategies/labels'
import { getSampleStrategies } from '../src/lib/demo-data/sample-strategies'
import { getStrategiesCopy } from '../src/lib/demo-data/strategies-copy'
import { ActionPlanPiece, StrategiesPiece } from '../src/lib/demo-data/strategies-pieces'

const PAGE_PATH = '/help/pages/strategies'
const LIST_PATH = `${PAGE_PATH}/strategy-list`
const RATIONALE_PATH = `${PAGE_PATH}/rationale`
const ACTION_PLAN_PATH = `${PAGE_PATH}/action-plan`
const BUILD_PATH = `${PAGE_PATH}/build-strategies`
const CONCEPT_PATH = '/help/concepts/strategies-to-action-plan'
const HTTP_STATUS_OK = 200
/** Longer than the sped-up build takes. */
const BUILD_WAIT_MS = 15_000

const VIEWPORTS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 900 },
} as const

/** Every widget, the page to look at it on, and its picture's name. */
const WIDGETS = [
  { name: 'strategies_wireframe', path: PAGE_PATH, picture: 'wireframe' },
  { name: 'strategies_strategy-details', path: LIST_PATH, picture: 'strategy-list' },
  { name: 'strategies_strategy-details', path: RATIONALE_PATH, picture: 'strategy-open' },
  { name: 'strategies_action-plan_wireframe', path: ACTION_PLAN_PATH, picture: 'action-plan-wireframe' },
  { name: 'strategies_action-plan', path: ACTION_PLAN_PATH, picture: 'action-plan' },
  { name: 'strategies_build-strategies', path: BUILD_PATH, picture: 'build' },
  { name: 'strategies_steps-to-actions', path: CONCEPT_PATH, picture: 'steps-to-actions' },
] as const

const loadExpectations = async () => {
  const [view, copy] = await Promise.all([getSampleStrategies(), getStrategiesCopy()])
  return { view, copy }
}
const getWidget = (page: Page, name: (typeof WIDGETS)[number]['name']) =>
  page.locator(`[data-interactive-widget="${name}"]`)
const getSwitch = (widget: Locator, name: string) => widget.getByRole('button', { name, exact: true })

/** How far the widget sticks out past the right edge of the screen, or its content past its own edge. */
async function getHorizontalOverflow(widget: Locator): Promise<number> {
  return widget.evaluate((element) => {
    const pastScreen = element.getBoundingClientRect().right - document.documentElement.clientWidth
    return Math.max(pastScreen, element.scrollWidth - element.clientWidth)
  })
}

for (const [viewportName, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(`at ${viewportName} width`, () => {
    test.use({ viewport, hasTouch: viewportName === 'phone' })

    for (const { name, path, picture } of WIDGETS) {
      test(`lays out ${picture} without overflow`, async ({ page }) => {
        await page.goto(path)
        const widget = getWidget(page, name)
        expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
        await expect(widget).toHaveScreenshot(`${picture}-${viewportName}.png`)
      })
    }

    test('lays out an open action without overflow', async ({ page }) => {
      const { view } = await loadExpectations()
      await page.goto(ACTION_PLAN_PATH)
      const widget = getWidget(page, 'strategies_action-plan')
      await widget.getByRole('button', { name: `${APP_LABELS.openAction}: ${view.actions[1]!.title}` }).click()
      await expect(widget.getByRole('heading', { name: APP_LABELS.actionTitle(2) })).toBeFocused()
      expect(await getHorizontalOverflow(widget)).toBeLessThanOrEqual(0)
      await expect(widget).toHaveScreenshot(`action-open-${viewportName}.png`)
    })
  })
}

test('every part of the Strategies tab wireframe explains itself and links to a page that exists', async ({ page }) => {
  const { copy } = await loadExpectations()
  await page.goto(PAGE_PATH)
  const widget = getWidget(page, 'strategies_wireframe')
  for (const piece of Object.values(StrategiesPiece)) {
    const { description, link } = copy.wireframe.pieces[piece]
    const box = widget.locator(`[data-piece="${piece}"]`)
    await expect(box).toHaveAttribute('href', link.href)
    await expect(box).toHaveAccessibleName(link.label)
    expect((await page.request.get(link.href)).status(), link.href).toBe(HTTP_STATUS_OK)
    await box.hover()
    await expect(page.getByRole('tooltip').filter({ hasText: description })).toBeVisible()
  }
  // Nothing inside a box is interactive: the only links are the boxes themselves.
  await expect(widget.getByRole('link')).toHaveCount(Object.values(StrategiesPiece).length)
  await expect(widget.getByRole('button')).toHaveCount(0)
})

test('every part of the action plan wireframe explains itself', async ({ page }) => {
  const { copy } = await loadExpectations()
  await page.goto(ACTION_PLAN_PATH)
  const widget = getWidget(page, 'strategies_action-plan_wireframe')
  for (const piece of Object.values(ActionPlanPiece)) {
    await widget.locator(`[data-piece="${piece}"]`).hover()
    const { description } = copy.wireframe.actionPlanPieces[piece]
    await expect(page.getByRole('tooltip').filter({ hasText: description })).toBeVisible()
  }
})

test('opens a strategy, one step at a time, with its past win', async ({ page }) => {
  const { view, copy } = await loadExpectations()
  await page.goto(LIST_PATH)
  const widget = getWidget(page, 'strategies_strategy-details')
  await expect(widget.getByText(copy.explore.emptyStrategy)).toBeVisible()

  const strategy = view.strategies[1]!
  const [firstStep, secondStep] = strategy.steps
  await widget.getByRole('button', { name: strategy.title }).click()
  await expect(widget.getByRole('heading', { name: strategy.title })).toBeFocused()
  await expect(widget.getByText(firstStep!.pastWins[0]!.displayName)).toBeVisible()

  await widget.getByRole('button', { name: secondStep!.title }).click()
  await expect(widget.getByText(secondStep!.pastWins[0]!.displayName)).toBeVisible()
  await expect(widget.getByText(firstStep!.pastWins[0]!.displayName)).toBeHidden()

  await widget.getByRole('button', { name: copy.explore.closeStrategy }).click()
  await expect(widget.getByRole('button', { name: strategy.title })).toBeFocused()
})

test('goes from a strategy to its action, through the plan, and back to a strategy', async ({ page }) => {
  const { view } = await loadExpectations()
  await page.goto(RATIONALE_PATH)
  const widget = getWidget(page, 'strategies_strategy-details')
  const [firstAction, secondAction] = view.actions

  await widget.getByRole('button', { name: `${APP_LABELS.action} ${firstAction!.title}` }).click()
  await expect(widget.getByRole('heading', { name: APP_LABELS.actionTitle(1) })).toBeFocused()
  await expect(getSwitch(widget, APP_LABELS.actionPlan)).toHaveAttribute('aria-pressed', 'true')
  await expect(widget.getByRole('button', { name: APP_LABELS.previousAction })).toBeDisabled()

  await widget.getByRole('button', { name: APP_LABELS.nextAction }).click()
  await expect(widget.getByRole('heading', { name: APP_LABELS.actionTitle(2) })).toBeVisible()
  await expect(widget.getByText(APP_LABELS.actionPosition(2, view.actions.length))).toBeVisible()
  await expect(widget.getByText(secondAction!.parts[0]!.description)).toBeVisible()

  const related = view.strategies.find((strategy) => strategy.id === secondAction!.strategyIds[0])!
  await widget.getByRole('button', { name: related.title }).last().click()
  await expect(widget.getByRole('heading', { name: related.title })).toBeFocused()

  await widget.getByRole('button', { name: APP_LABELS.goToActionPlan }).click()
  await expect(widget.getByRole('heading', { name: APP_LABELS.actionPlan })).toBeFocused()
})

test('builds strategies, ending with the first one, and can start again', async ({ page }) => {
  const { view, copy } = await loadExpectations()
  await page.goto(BUILD_PATH)
  const widget = getWidget(page, 'strategies_build-strategies')
  await widget.getByRole('button', { name: APP_LABELS.buildStrategies }).click()
  await expect(widget.getByRole('progressbar', { name: copy.build.progressLabel })).toBeVisible()
  await expect(widget.getByText(copy.build.readyTitle)).toBeVisible({ timeout: BUILD_WAIT_MS })
  await expect(widget.getByText(view.strategies[0]!.title)).toBeVisible()
  await widget.getByRole('button', { name: copy.build.restart }).click()
  await expect(widget.getByRole('button', { name: APP_LABELS.buildStrategies })).toBeVisible()
})

test('clicking an action highlights exactly the steps it covers', async ({ page }) => {
  const { view } = await loadExpectations()
  await page.goto(CONCEPT_PATH)
  const widget = getWidget(page, 'strategies_steps-to-actions')
  for (const action of view.actions) {
    await widget.getByRole('button', { name: action.title }).click()
    const steps = view.strategies.flatMap((strategy) =>
      strategy.steps.filter((_, stepIndex) =>
        action.fromSteps.some((from) => from.strategyId === strategy.id && from.stepIndex === stepIndex),
      ),
    )
    await expect(widget.locator('[data-covered="true"]')).toHaveCount(steps.length)
    for (const step of steps) {
      await expect(widget.locator('[data-covered="true"]', { hasText: step.title })).toBeVisible()
    }
  }
})
