import { describe, expectTypeOf, it } from 'vitest'
import type { AnnotationProps } from './annotation/Annotation'
import type { InteractiveWidgetProps } from './product/InteractiveWidget'
import { IndicatorKey } from './product/opportunity-indicators/labels'

/**
 * Type checks for the props of MDX components (run by `tsc`, e.g. in `npm run build`). Each @ts-expect-error
 * line must fail to compile; if one ever compiles, tsc reports the unused directive.
 */
describe('MDX component props', () => {
  it('limits <Annotation type> to the known types', () => {
    expectTypeOf<AnnotationProps['type']>().toEqualTypeOf<
      'concept' | 'page' | 'integration' | 'workflow' | 'glossary'
    >()
    // @ts-expect-error: not an annotation type
    const props: AnnotationProps['type'] = 'person'
    void props
  })

  it('limits <InteractiveWidget open> to the values that widget accepts', () => {
    const health: InteractiveWidgetProps = { name: 'opportunity-details_health-indicators', open: IndicatorKey.Health }
    const history: InteractiveWidgetProps = { name: 'opportunity-details_core-properties', open: 'close-date-history' }
    const plain: InteractiveWidgetProps = { name: 'dashboard_forecast-chart' }
    const part: InteractiveWidgetProps = { name: 'opportunity-details_health-indicators_health-reasons' }
    // @ts-expect-error: a part shown on its own has no open option
    const partOpen: InteractiveWidgetProps = {
      name: 'opportunity-details_health-indicators_health-reasons',
      open: IndicatorKey.Health,
    }
    // @ts-expect-error: not a widget
    const unknownWidget: InteractiveWidgetProps = { name: 'no-such-widget' }
    // @ts-expect-error: another widget's open value
    const wrongOpen: InteractiveWidgetProps = {
      name: 'opportunity-details_health-indicators',
      open: 'close-date-history',
    }
    // @ts-expect-error: this widget has no open option
    const noOpen: InteractiveWidgetProps = { name: 'dashboard_forecast-chart', open: IndicatorKey.Health }
    void [health, history, plain, part, partOpen, unknownWidget, wrongOpen, noOpen]
  })
})
