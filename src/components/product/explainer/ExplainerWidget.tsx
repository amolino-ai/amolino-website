import { getExplainer, type ExplainerName } from '@/lib/demo-data/explainer-copy'
import type { LoadedWidget, WidgetEntry } from '../InteractiveWidget'
import { Explainer } from './Explainer'

/** Draws an explainer's YAML file with Explainer. */
async function loadExplainerWidget(name: ExplainerName): Promise<LoadedWidget> {
  const content = await getExplainer(name)
  return { content: <Explainer content={content} />, hint: content.hint }
}

/** `<InteractiveWidget name="opportunity-details_core-properties_close-date-evidence" />` */
export const CLOSE_DATE_EVIDENCE_WIDGET: WidgetEntry = { load: () => loadExplainerWidget('close-date-evidence') }
