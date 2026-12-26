import { PipelinePatternCardKey } from '@/lib/demo-data/app-types.generated'
import { getPipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import { getSamplePipelines } from '@/lib/demo-data/sample-pipelines'
import type { LoadedWidget, WidgetEntry } from '../InteractiveWidget'
import { getPipelineViews } from './cards'
import { PatternCardView } from './PatternCardView'
import { PipelinePatterns } from './PipelinePatterns'
import { PipelinePatternsMap } from './PipelinePatternsMap'
import { SalesCycleWindows } from './SalesCycleWindows'

/** The Pipeline page's entries in InteractiveWidget's list. Articles use `<InteractiveWidget name="..." />`. */

async function loadPipelinePatterns(): Promise<LoadedWidget> {
  const [sample, copy] = await Promise.all([getSamplePipelines(), getPipelinePatternsCopy()])
  return { content: <PipelinePatterns pipelines={getPipelineViews(sample, copy)} copy={copy} />, hint: copy.pageHint }
}

/** The page as a wireframe, showing the first sample pipeline because every one of its cards has deals. */
async function loadPipelinePatternsWireframe(): Promise<LoadedWidget> {
  const [sample, copy] = await Promise.all([getSamplePipelines(), getPipelinePatternsCopy()])
  const pipeline = getPipelineViews(sample, copy)[0]!
  return { content: <PipelinePatternsMap pipeline={pipeline} copy={copy} />, hint: copy.wireframe.hint }
}

async function loadPatternCard(key: PipelinePatternCardKey): Promise<LoadedWidget> {
  const [sample, copy] = await Promise.all([getSamplePipelines(), getPipelinePatternsCopy()])
  const pipelines = getPipelineViews(sample, copy).map(({ id, name, cards }) => ({ id, name, card: cards[key] }))
  return { content: <PatternCardView patternKey={key} pipelines={pipelines} copy={copy} />, hint: copy.cardHint }
}

async function loadSalesCycleWindows(): Promise<LoadedWidget> {
  const [sample, { salesCycle }] = await Promise.all([getSamplePipelines(), getPipelinePatternsCopy()])
  return {
    content: <SalesCycleWindows initialDays={sample.pipelines[0]!.average_sales_cycle_days} copy={salesCycle} />,
    hint: salesCycle.hint,
  }
}

const cardWidget = (key: PipelinePatternCardKey): WidgetEntry => ({ load: () => loadPatternCard(key) })

export const PIPELINE_PATTERNS_WIDGET: WidgetEntry = { load: loadPipelinePatterns }
export const PIPELINE_PATTERNS_WIREFRAME_WIDGET: WidgetEntry = { load: loadPipelinePatternsWireframe }
export const SALES_CYCLE_WINDOWS_WIDGET: WidgetEntry = { load: loadSalesCycleWindows }

export const STALLED_WIDGET = cardWidget(PipelinePatternCardKey.Stalled)
export const SLIPPING_WIDGET = cardWidget(PipelinePatternCardKey.Slipping)
export const ZOMBIE_WIDGET = cardWidget(PipelinePatternCardKey.Zombie)
export const GONE_SILENT_WIDGET = cardWidget(PipelinePatternCardKey.GoneSilent)
export const PUSHED_IN_WIDGET = cardWidget(PipelinePatternCardKey.PushedIn)
export const PAST_CLOSE_DATE_WIDGET = cardWidget(PipelinePatternCardKey.PastCloseDate)
export const MISSING_CLOSE_AMOUNT_WIDGET = cardWidget(PipelinePatternCardKey.MissingCloseAmount)
export const HOLLOW_QUALIFICATION_WIDGET = cardWidget(PipelinePatternCardKey.HollowQualification)
export const NEXT_STEP_MISSING_WIDGET = cardWidget(PipelinePatternCardKey.NextStepMissing)
export const THIN_STAKEHOLDER_ENGAGEMENT_WIDGET = cardWidget(PipelinePatternCardKey.StakeholderEngagement)
