import { getSampleSituations } from '@/lib/demo-data/sample-situations'
import { getSampleStrategies } from '@/lib/demo-data/sample-strategies'
import { getStrategiesCopy } from '@/lib/demo-data/strategies-copy'
import { StrategiesPiece } from '@/lib/demo-data/strategies-pieces'
import type { LoadedWidget, OpenableWidgetEntry, WidgetEntry } from '../InteractiveWidget'
import { PartsGuide } from '../shared/PartsGuide'
import { ActionPlanMap } from './ActionPlanMap'
import { BuildStrategies } from './BuildStrategies'
import { StrategiesPart } from './labels'
import { SituationsMap } from './SituationsMap'
import { StepsToActions } from './StepsToActions'
import { Strategies } from './Strategies'

/** The strategies entries in InteractiveWidget's list. Articles use `<InteractiveWidget name="strategies_..." />`. */

const loadSample = () => Promise.all([getSampleStrategies(), getStrategiesCopy()])

/** The live widget, starting on one of its parts, optionally with that part's first item open. */
async function loadStrategies(part: StrategiesPart, isFirstOpen: boolean): Promise<LoadedWidget> {
  const [view, { explore }] = await loadSample()
  return {
    content: <Strategies view={view} copy={explore} initialPart={part} isFirstOpen={isFirstOpen} />,
    hint: part === StrategiesPart.Strategies ? explore.strategyDetailsHint : explore.actionPlanHint,
  }
}

async function loadBuildStrategies(): Promise<LoadedWidget> {
  const [view, { build }] = await loadSample()
  return { content: <BuildStrategies firstStrategy={view.strategies[0]!} copy={build} />, hint: build.hint }
}

async function loadStepsToActions(): Promise<LoadedWidget> {
  const [view, { stepsToActions }] = await loadSample()
  return { content: <StepsToActions view={view} copy={stepsToActions} />, hint: stepsToActions.hint }
}

/** The live widget with a letter on each part, and its first strategy open so that every part shows. */
async function loadStrategiesTab(): Promise<LoadedWidget> {
  const [{ content }, { guide }] = await Promise.all([
    loadStrategies(StrategiesPart.Strategies, true),
    getStrategiesCopy(),
  ])
  const parts = Object.values(StrategiesPiece).map((id) => ({ id, ...guide.parts[id] }))
  return {
    content: (
      <PartsGuide label={guide.label} pinLabel={guide.pinLabel} parts={parts}>
        {content}
      </PartsGuide>
    ),
    hint: guide.hint,
  }
}

async function loadActionPlanWireframe(): Promise<LoadedWidget> {
  const [view, { actionPlanWireframe }] = await loadSample()
  return { content: <ActionPlanMap view={view} copy={actionPlanWireframe} />, hint: actionPlanWireframe.hint }
}

async function loadSituationsWireframe(): Promise<LoadedWidget> {
  const view = await getSampleSituations()
  // Phones stack the boxes without the lines that the hint is about.
  return { content: <SituationsMap view={view} />, hint: view.hint, hintFrom: 'sm' }
}

/** `open="first"` starts with the first strategy or action open. */
const FIRST_OPEN = ['first'] as const
type FirstOpen = (typeof FIRST_OPEN)[number]

const partWidget = (part: StrategiesPart): OpenableWidgetEntry<FirstOpen> => ({
  load: (open) => loadStrategies(part, open !== undefined),
  openValues: FIRST_OPEN,
})

export const STRATEGIES_TAB_WIDGET: WidgetEntry = { load: loadStrategiesTab }
export const ACTION_PLAN_WIREFRAME_WIDGET: WidgetEntry = { load: loadActionPlanWireframe }
export const SITUATIONS_WIREFRAME_WIDGET: WidgetEntry = { load: loadSituationsWireframe }
export const STRATEGY_DETAILS_WIDGET = partWidget(StrategiesPart.Strategies)
export const ACTION_PLAN_WIDGET = partWidget(StrategiesPart.ActionPlan)
export const BUILD_STRATEGIES_WIDGET: WidgetEntry = { load: loadBuildStrategies }
export const STEPS_TO_ACTIONS_WIDGET: WidgetEntry = { load: loadStepsToActions }
