/** How many steps the Pipeline page's charts have above zero (Y_AXIS_SPLIT_COUNT). */
const AXIS_STEPS = 3
const NICE_STEPS = [1, 2, 5, 10] as const
const DECIMAL_BASE = 10

/** The app's getNiceAxisStep: rounds up to 1, 2, 5 or 10 times a power of ten. */
function getNiceStep(value: number): number {
  if (value <= 0) return 1
  const magnitude = DECIMAL_BASE ** Math.floor(Math.log10(value))
  return NICE_STEPS.find((step) => value / magnitude <= step)! * magnitude
}

/** Axis labels from 0 up, e.g. [0, 50000, 100000, 150000]. Counts never use steps smaller than 1. */
export function getAxisTicks(maxValue: number, isCount: boolean): number[] {
  const step = getNiceStep(maxValue / AXIS_STEPS)
  const size = isCount ? Math.max(step, 1) : step
  return Array.from({ length: AXIS_STEPS + 1 }, (_, index) => index * size)
}
