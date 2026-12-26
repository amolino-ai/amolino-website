/**
 * Number formatting that matches the Amolino app's `formatNumberCompact`
 * (app/web/utils/localFormatNumber.ts), e.g. 271200 -> "$271.2K", -1600000 -> "$-1.6M".
 *
 * The app formats with the browser's locale; we pin one so server and client render the same text.
 */
const DISPLAY_LOCALE = 'en-US'
const DISPLAY_CURRENCY = 'USD'
const COMPACT_FRACTION_DIGITS = 1

const COMPACT_UNITS = [
  { threshold: 1_000_000_000_000, suffix: 'T' },
  { threshold: 1_000_000_000, suffix: 'B' },
  { threshold: 1_000_000, suffix: 'M' },
  { threshold: 1_000, suffix: 'K' },
] as const

const numberFormatter = new Intl.NumberFormat(DISPLAY_LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: COMPACT_FRACTION_DIGITS,
})

const currencySymbol =
  new Intl.NumberFormat(DISPLAY_LOCALE, { style: 'currency', currency: DISPLAY_CURRENCY })
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value ?? ''

function abbreviateNumber(value: number): string {
  const unit = COMPACT_UNITS.find(({ threshold }) => Math.abs(value) >= threshold)
  if (!unit) return numberFormatter.format(value)
  return numberFormatter.format(value / unit.threshold).replace(/\.0$/, '') + unit.suffix
}

export function formatCurrencyCompact(value: number): string {
  return `${currencySymbol}${abbreviateNumber(value)}`
}

const currencyFormatter = new Intl.NumberFormat(DISPLAY_LOCALE, {
  style: 'currency',
  currency: DISPLAY_CURRENCY,
  maximumFractionDigits: 0,
})

/** Whole-dollar amounts, as Core properties shows a deal's value (CorePropertiesBlock.tsx), e.g. "$1,150,000". */
export function formatCurrency(value: number): string {
  return currencyFormatter.format(value)
}

/**
 * Date formatting that matches the app's `formatISODate` calls. Sample dates are calendar dates (YYYY-MM-DD) or
 * UTC date-times, so we format in UTC: a reader in any timezone sees the same day the sample data says.
 */
const DISPLAY_TIME_ZONE = 'UTC'

const dateFormatters = {
  /** "November 30": HealthCloseDate.tsx */
  monthDay: new Intl.DateTimeFormat(DISPLAY_LOCALE, { month: 'long', day: 'numeric', timeZone: DISPLAY_TIME_ZONE }),
  /** "Oct 16": BlockersDrawerContent.tsx */
  shortMonthDay: new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    month: 'short',
    day: 'numeric',
    timeZone: DISPLAY_TIME_ZONE,
  }),
  /** "Oct 05": HealthHistory.tsx axis labels */
  axisDay: new Intl.DateTimeFormat(DISPLAY_LOCALE, { month: 'short', day: '2-digit', timeZone: DISPLAY_TIME_ZONE }),
  /** "Dec 31, 2026": Core properties and Activity details dates (formatDateLabel) */
  mediumDate: new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: DISPLAY_TIME_ZONE,
  }),
  /** "October 16, 2026": the Strategies tab's "Created at" (StrategiesTab.tsx) */
  longDate: new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: DISPLAY_TIME_ZONE,
  }),
  /** "Oct 05, 2026": HealthHistory.tsx tooltip */
  fullDay: new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: DISPLAY_TIME_ZONE,
  }),
  /** "October 2026": the Activity timeline's month headings (ActivityDrawerContent/helpers.ts) */
  monthYear: new Intl.DateTimeFormat(DISPLAY_LOCALE, { month: 'long', year: 'numeric', timeZone: DISPLAY_TIME_ZONE }),
  /** "Oct 20, 14:30": Timeline/helpers.tsx formatRelativeDate, for entries older than a day */
  dayTime: new Intl.DateTimeFormat(DISPLAY_LOCALE, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: DISPLAY_TIME_ZONE,
  }),
} as const

export type DateFormat = keyof typeof dateFormatters

/** Formats a YYYY-MM-DD date or an ISO date-time. */
export function formatDate(value: string, format: DateFormat): string {
  return dateFormatters[format].format(toDate(value))
}

/** A YYYY-MM-DD date is read as midnight UTC; a date-time keeps its own offset. */
export function toDate(value: string): Date {
  return new Date(value.includes('T') ? value : `${value}T00:00:00Z`)
}
