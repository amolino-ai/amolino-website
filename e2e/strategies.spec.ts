/**
 * Screenshot, layout and interaction tests for the strategies and action plan widgets.
 * Data and text come from the same files the widgets use, so editing them doesn't break tests.
 * Update the baselines after an intended visual change with: npm run test:e2e -- --update-snapshots
 */
import { expect, test, type Locator, type Page } from '@playwright/test'
import { APP_LABELS } from '../src/components/product/strategies/labels'
import { getSampleSituations } from '../src/lib/demo-data/sample-situations'
import { getSampleStrategies } from '../src/lib/demo-data/sample-strategies'
import { getStrategiesCopy } from '../src/lib/demo-data/strategies-copy'
import { ActionPlanPiece, StrategiesPiece } from '../src/lib/demo-data/strategies-pieces'

const PAGE_PATH = '/help/pages/strategies'
const ACTION_PLAN_PATH = `${PAGE_PATH}/action-plan`
const PAST_WIN_PATH = '/help/how-do-i/use-a-past-win-to-move-a-deal-forward'
const CONCEPT_PATH = '/help/concepts/strategies-to-action-plan'
const SITUATIONS_PATH = '/help/concepts/opportunity-strategies'
/** Pages that are now sections of the Strategies page, and those sections' ids. */
const OLD_PAGES = {
  'build-strategies': 'build-strategies',
  'strategy-list': 'strategy-list',
  'summary-and-steps': 'summary',
  rationale: 'rationale',
} as const
/** Longer than the sped-up build takes. */
const BUILD_WAIT_MS = 15_000

const VIEWPORTS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 900 },
} as const

/** Every widget, the page to look at it on, and its picture's name. */
const WIDGETS = [
  { name: 'strategies_strategies-tab', path: PAGE_PATH, picture: 'strategies-tab' },
  { name: 'strategies_strategy-details', path: PAST_WIN_PATH, picture: 'strategy-open' },
  { name: 'strategies_action-plan_wireframe', path: ACTION_PLAN_PATH, picture: 'action-plan-wireframe' },
  { name: 'strategies_action-plan', path: ACTION_PLAN_PATH, picture: 'action-plan' },
  { name: 'strategies_build-strategies', path: PAGE_PATH, picture: 'build' },
  { name: 'strategies_steps-to-actions', path: CONCEPT_PATH, picture: 'steps-to-actions' },
  { name: 'strategies_situations_wireframe', path: SITUATIONS_PATH, picture: 'situations' },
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

test('each letter on the Strategies tab outlines its part, and goes to the section with the same letter', async ({
  page,
}) => {
  const { copy } = await loadExpectations()
  await page.goto(PAGE_PATH)
  const widget = getWidget(page, 'strategies_strategies-tab')
  const names = widget.getByRole('navigation', { name: copy.guide.label })
  const outlined = widget.locator('[data-pointed-at]')

  for (const [index, piece] of Object.values(StrategiesPiece).entries()) {
    const { name, link } = copy.guide.parts[piece]
    const letter = 'ABCDE'.charAt(index)
    const pin = widget.locator(`[data-pin="${piece}"]`)
    const nameLink = names.getByRole('link', { name, exact: true })
    await expect(pin).toHaveText(letter)
    await expect(nameLink).toHaveText(`${letter}${name}`)
    for (const target of [pin, nameLink]) {
      await expect(target).toHaveAttribute('href', link)
      await target.hover()
      await expect(outlined).toHaveCount(1)
      await expect(outlined.locator(`[data-pin="${piece}"]`)).toBeVisible()
    }
    await pin.click()
    await expect(page).toHaveURL(`${PAGE_PATH}${link}`)
    const heading = page.locator(link)
    await expect(heading).toHaveText(`${letter}${name}`)
    await expect(heading).toBeInViewport()
  }
})

test('the Strategies tab still works like the app, and its letters follow what is open', async ({ page }) => {
  const { view, copy } = await loadExpectations()
  await page.goto(PAGE_PATH)
  const widget = getWidget(page, 'strategies_strategies-tab')
  const getPin = (piece: StrategiesPiece) => widget.locator(`[data-pin="${piece}"]`)
  const secondStep = view.strategies[0]!.steps[1]!

  await widget.getByRole('button', { name: secondStep.title }).click()
  await expect(
    widget.getByRole('listitem').filter({ has: page.locator(`[data-pin="${StrategiesPiece.Steps}"]`) }),
  ).toContainText(secondStep.title)
  await expect(getPin(StrategiesPiece.Rationale)).toBeVisible()

  await widget.getByRole('button', { name: copy.explore.closeStrategy }).click()
  await expect(widget.locator('[data-pin]')).toHaveCount(1)
  await expect(getPin(StrategiesPiece.StrategyList)).toBeVisible()
})

test('the widget has no letters on pages without a section for each part', async ({ page }) => {
  await page.goto(PAST_WIN_PATH)
  const widget = getWidget(page, 'strategies_strategy-details')
  await expect(widget.getByText(APP_LABELS.rationale)).toBeVisible()
  await expect(widget.locator('[data-pin]')).toHaveCount(0)
})

for (const [oldPage, section] of Object.entries(OLD_PAGES)) {
  test(`the old ${oldPage} page goes to its section`, async ({ page }) => {
    await page.goto(`${PAGE_PATH}/${oldPage}`)
    await expect(page).toHaveURL(`${PAGE_PATH}#${section}`)
    await expect(page.locator(`#${section}`)).toBeInViewport()
  })
}

test('every part of the action plan wireframe explains itself', async ({ page }) => {
  const { copy } = await loadExpectations()
  await page.goto(ACTION_PLAN_PATH)
  const widget = getWidget(page, 'strategies_action-plan_wireframe')
  for (const piece of Object.values(ActionPlanPiece)) {
    await widget.locator(`[data-piece="${piece}"]`).hover()
    const { description } = copy.actionPlanWireframe.pieces[piece]
    await expect(page.getByRole('tooltip').filter({ hasText: description })).toBeVisible()
  }
})

test('every box of the situations wireframe explains itself, and none are interactive', async ({ page }) => {
  const { pastDeals, situations, labels, actionPlan } = await getSampleSituations()
  const boxes = [
    ...pastDeals.map(({ id, name, explanation }) => ({ piece: id, name, explanation })),
    ...situations.map(({ id, name, explanation }) => ({ piece: id, name, explanation })),
    ...situations.map(({ id, strategyExplanation }) => ({
      piece: `${id}-strategy`,
      name: labels.strategy,
      explanation: strategyExplanation,
    })),
    { piece: 'action-plan', name: labels.actionPlan, explanation: actionPlan.explanation },
  ]
  await page.goto(SITUATIONS_PATH)
  const widget = getWidget(page, 'strategies_situations_wireframe')
  await expect(widget.locator('[data-piece]')).toHaveCount(boxes.length)
  for (const { piece, name, explanation } of boxes) {
    await widget.locator(`[data-piece="${piece}"]`).hover()
    // By name too, because the situations share an explanation and the last box's can still be fading out.
    await expect(
      page.getByRole('tooltip').filter({ hasText: name }).filter({ hasText: explanation }),
      piece,
    ).toBeVisible()
  }
  await expect(widget.getByRole('link')).toHaveCount(0)
  await expect(widget.getByRole('button')).toHaveCount(0)
})

test('pointing at a step, a situation or a past deal lights up its path, and nothing else', async ({ page }) => {
  const { pastDeals, situations, actionPlan } = await getSampleSituations()
  const lessons = situations.flatMap((situation) => situation.lessons)
  const situation = situations[2]!
  const step = situations[0]!.lessons[0]!
  const deal = pastDeals.find(({ lessonIds }) => lessonIds.length > 1)!

  await page.goto(SITUATIONS_PATH)
  const widget = getWidget(page, 'strategies_situations_wireframe')
  const parts = widget.locator('[data-lessons]')
  const cases = [
    { target: parts.filter({ hasText: step.step }), lessonIds: [step.id] },
    { target: parts.filter({ hasText: situation.effect }), lessonIds: situation.lessons.map(({ id }) => id) },
    { target: widget.locator(`[data-piece="${deal.id}"]`), lessonIds: deal.lessonIds },
  ]
  for (const { target, lessonIds } of cases) {
    await target.hover()
    const getPath = (ids: string[]) => (ids.some((id) => lessonIds.includes(id)) ? 'lit' : 'faded')
    for (const { id, whatWorked, step: stepText } of lessons) {
      await expect(parts.filter({ hasText: whatWorked })).toHaveAttribute('data-path', getPath([id]))
      await expect(parts.filter({ hasText: stepText })).toHaveAttribute('data-path', getPath([id]))
    }
    for (const pastDeal of pastDeals) {
      const part = widget.locator(`[data-piece="${pastDeal.id}"] [data-lessons]`)
      await expect(part).toHaveAttribute('data-path', getPath(pastDeal.lessonIds))
    }
    for (const action of actionPlan.actions) {
      await expect(parts.filter({ hasText: action.title })).toHaveAttribute('data-path', getPath(action.lessonIds))
    }
    // One line per lesson, from what the team did to its step.
    await expect(widget.locator('span[data-path="lit"]')).toHaveCount(lessonIds.length)
  }

  await page.mouse.move(0, 0)
  await expect(widget.locator('[data-path="lit"], [data-path="faded"]')).toHaveCount(0)
})

test('opens a strategy, one step at a time, with its past win', async ({ page }) => {
  const { view, copy } = await loadExpectations()
  await page.goto(PAST_WIN_PATH)
  const widget = getWidget(page, 'strategies_strategy-details')
  // The first strategy starts open.
  await widget.getByRole('button', { name: copy.explore.closeStrategy }).click()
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
  await page.goto(PAST_WIN_PATH)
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
  await page.goto(PAGE_PATH)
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
