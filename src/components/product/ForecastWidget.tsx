import { getForecastChartCopy } from '@/lib/demo-data/forecast-chart-copy'
import { getForecastBreakdown } from '@/lib/demo-data/forecast-derive'
import { getSampleCompany } from '@/lib/demo-data/sample-company'
import { ForecastBlock } from './ForecastBlock'
import type { LoadedWidget, WidgetEntry } from './InteractiveWidget'

/**
 * The `dashboard_forecast-chart` entry in InteractiveWidget's list: the Forecast block for the sample company's current
 * quarter. Articles use `<InteractiveWidget name="dashboard_forecast-chart" />`, not this directly.
 */
async function loadForecastWidget(): Promise<LoadedWidget> {
  const [company, copy] = await Promise.all([getSampleCompany(), getForecastChartCopy()])
  const breakdown = getForecastBreakdown(company, { quarter: company.current_quarter })
  return {
    content: <ForecastBlock breakdown={breakdown} copy={copy} />,
    hint: copy.hint,
    // The chart shows its own phone hint in the details panel, where tapped details replace it.
    hintFrom: 'sm',
  }
}

export const FORECAST_CHART_WIDGET: WidgetEntry = { load: loadForecastWidget }
