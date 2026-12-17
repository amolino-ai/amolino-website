import { EXPLAINERS, getExplainer, type ExplainerName } from '@/lib/demo-data/explainer-copy'
import type { WidgetEntry } from '../InteractiveWidget'
import { Explainer } from './Explainer'

const EXPLAINER_WIDGET_PREFIX = 'explainer-'

/**
 * One InteractiveWidget entry per explainer, named `explainer-<name>`: e.g.
 * `<InteractiveWidget name="explainer-close-date-evidence" />`. Each draws its YAML file with Explainer.
 */
export const EXPLAINER_WIDGETS = Object.fromEntries(
  EXPLAINERS.map((name) => [
    `${EXPLAINER_WIDGET_PREFIX}${name}`,
    {
      load: async () => {
        const content = await getExplainer(name)
        return { content: <Explainer content={content} />, hint: content.hint }
      },
    },
  ]),
) as Record<`${typeof EXPLAINER_WIDGET_PREFIX}${ExplainerName}`, WidgetEntry>
