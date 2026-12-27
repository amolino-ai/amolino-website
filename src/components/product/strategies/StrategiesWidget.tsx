import { getSampleSituations } from '@/lib/demo-data/sample-situations'
import { getSampleStrategies } from '@/lib/demo-data/sample-strategies'
import { getStrategiesCopy } from '@/lib/demo-data/strategies-copy'
import type { LoadedWidget, OpenableWidgetEntry, WidgetEntry } from '../InteractiveWidget'
import { BuildStrategies } from './BuildStrategies'
import { StrategiesPart } from './labels'
import { SituationsMap } from './SituationsMap'
import { StepsToActions } from './StepsToActions'
import { Strategies } from './Strategies'
import { ActionPlanMap, StrategiesMap } from './StrategiesMap'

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

async function loadStrategiesWireframe(): Promise<LoadedWidget> {
  const [view, { wireframe }] = await loadSample()
  return { content: <StrategiesMap view={view} copy={wireframe} />, hint: wireframe.hint }
}

async function loadActionPlanWireframe(): Promise<LoadedWidget> {
  const [view, { wireframe }] = await loadSample()
  return { content: <ActionPlanMap view={view} copy={wireframe} />, hint: wireframe.actionPlanHint }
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

export const STRATEGIES_WIREFRAME_WIDGET: WidgetEntry = { load: loadStrategiesWireframe }
export const ACTION_PLAN_WIREFRAME_WIDGET: WidgetEntry = { load: loadActionPlanWireframe }
export const SITUATIONS_WIREFRAME_WIDGET: WidgetEntry = { load: loadSituationsWireframe }
export const STRATEGY_DETAILS_WIDGET = partWidget(StrategiesPart.Strategies)
export const ACTION_PLAN_WIDGET = partWidget(StrategiesPart.ActionPlan)
export const BUILD_STRATEGIES_WIDGET: WidgetEntry = { load: loadBuildStrategies }
export const STEPS_TO_ACTIONS_WIDGET: WidgetEntry = { load: loadStepsToActions }
