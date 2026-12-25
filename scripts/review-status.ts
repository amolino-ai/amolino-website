/**
 * Lists every page on the site by review status: reviewed, unreviewed, or built in code.
 *
 *   npm run review:status               summary, then a table of pages for each status
 *   npm run review:status -- --summary  summary only
 *   npm run review:status -- --json     every page as JSON
 *
 * Pages come from the last build's sitemap (run `npm run build` first), plus every MDX page read
 * fresh from content/, so a new help article shows up even before the next build. A YAML page's review
 * is read from its file in YAML_PAGE_FILES (src/lib/content/page-review-files.ts).
 */

import fs from 'fs'
import path from 'path'
import {
  Align,
  bar,
  createPaint,
  renderTable,
  shouldUseColor,
  Style,
  TABLE_SEPARATOR,
  type TableColumn,
  type TableRow,
} from '../src/lib/cli/terminal'
import { allContentPages } from '../src/lib/content/content-routes'
import { allReviewablePages, readReviewFields } from '../src/lib/content/page-review-files'
import { getPageReviewStatus, PageArea, ReviewStatus, type PageReviewStatus } from '../src/lib/content/review-status'

const SITEMAP_PATH = '.next/server/app/sitemap.xml.body'
const APP_DIR = 'src/app'
const APP_CODE_PAGE = 'page.tsx'

const JSON_FLAG = '--json'
const SUMMARY_FLAG = '--summary'
const JSON_INDENT = 2
const EXIT_CODE_OK = 0
const EXIT_CODE_NO_BUILD = 1

/** Used when stdout isn't a terminal (piped to a file), so tables don't get cut short. */
const DEFAULT_REPORT_WIDTH = 160
const SUMMARY_BAR_WIDTH = 30
const PERCENT = 100
const INDENT = '  '

const paint = createPaint(shouldUseColor())

const STATUS_DISPLAY: Record<ReviewStatus, { label: string; symbol: string; style: Style; hint: string }> = {
  [ReviewStatus.Reviewed]: {
    label: 'Reviewed',
    symbol: '✔',
    style: Style.Green,
    hint: 'reviewedOn and reviewedBy are set',
  },
  [ReviewStatus.Unreviewed]: {
    label: 'Unreviewed',
    symbol: '○',
    style: Style.Yellow,
    hint: 'MDX or YAML file without reviewedOn / reviewedBy',
  },
  [ReviewStatus.Invalid]: {
    label: 'Invalid review',
    symbol: '✖',
    style: Style.Red,
    hint: 'one of reviewedOn / reviewedBy, or a bad date',
  },
  [ReviewStatus.BuiltInCode]: {
    label: 'Built in code',
    symbol: '–',
    style: Style.Cyan,
    hint: 'no MDX or YAML file to review',
  },
}
const STATUS_ORDER = [ReviewStatus.Reviewed, ReviewStatus.Unreviewed, ReviewStatus.Invalid, ReviewStatus.BuiltInCode]
const AREA_ORDER = [PageArea.Website, PageArea.Help, PageArea.Blog, PageArea.Glossary]

/** How a page without a content file is built, for the "Built from" column. */
const BUILT_FROM = {
  code: 'code (page.tsx)',
  dynamicRoute: 'code (dynamic route)',
} as const

// ---------- collecting ----------

/** URL paths of every page in the last build's sitemap, e.g. "/" and "/pricing". */
function readSitemapPaths(): string[] {
  const sitemap = fs.readFileSync(SITEMAP_PATH, 'utf-8')
  return [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).pathname)
}

/** The page.tsx in src/app for a route built in code, e.g. /company -> src/app/company/page.tsx. */
function appCodePageFile(pagePath: string): string | undefined {
  const file = path.join(APP_DIR, pagePath, APP_CODE_PAGE)
  return fs.existsSync(file) ? file : undefined
}

/**
 * A page with a content file (MDX, or YAML from YAML_PAGE_FILES) is reviewed or not by that file; one without
 * frontmatter or review fields counts as unreviewed. A page built in code has no content file to review.
 */
function collectStatuses(): PageReviewStatus[] {
  const contentFileByPath = new Map(allReviewablePages().map((page) => [page.path, page.file]))
  const paths = new Set([...readSitemapPaths(), ...allContentPages().map((page) => page.path)])

  return [...paths]
    .map((pagePath) => {
      const contentFile = contentFileByPath.get(pagePath)
      if (contentFile) {
        return getPageReviewStatus({ path: pagePath, file: contentFile }, readReviewFields(contentFile) ?? {})
      }
      return getPageReviewStatus({ path: pagePath, file: appCodePageFile(pagePath) }, null)
    })
    .sort((a, b) => AREA_ORDER.indexOf(a.area) - AREA_ORDER.indexOf(b.area) || a.path.localeCompare(b.path))
}

// ---------- printing ----------

/** The terminal's width, or $COLUMNS, or a wide default when output is piped. */
function reportWidth(): number {
  const fromEnv = Number(process.env.COLUMNS)
  return process.stdout.columns ?? (Number.isInteger(fromEnv) && fromEnv > 0 ? fromEnv : DEFAULT_REPORT_WIDTH)
}
const statusTitle = (status: ReviewStatus) => `${STATUS_DISPLAY[status].symbol} ${STATUS_DISPLAY[status].label}`
const countOf = (pages: PageReviewStatus[], status: ReviewStatus) =>
  pages.filter((page) => page.status === status).length

/** Statuses to show: all but Invalid, which only appears when some page has it. */
function visibleStatuses(pages: PageReviewStatus[]): ReviewStatus[] {
  return STATUS_ORDER.filter((status) => status !== ReviewStatus.Invalid || countOf(pages, status) > 0)
}

function table(columns: TableColumn[], rows: TableRow[]): string {
  const indented = renderTable(columns, rows, { maxWidth: reportWidth() - INDENT.length, paint })
  return indented
    .split('\n')
    .map((line) => INDENT + line)
    .join('\n')
}

function formatBuildTime(date: Date): string {
  return date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
}

function printHeader(pages: PageReviewStatus[]) {
  const builtAt = formatBuildTime(fs.statSync(SITEMAP_PATH).mtime)
  console.log()
  console.log(paint(`${INDENT}Page review status`, Style.Bold) + paint(`  ·  ${pages.length} pages`, Style.Dim))
  console.log(paint(`${INDENT}Sitemap from the build of ${builtAt} · content files read now`, Style.Dim))
  console.log()
}

/** One line per status: symbol, label, count, a bar and a percentage. */
function printStatusBars(pages: PageReviewStatus[]) {
  const labelWidth = Math.max(...visibleStatuses(pages).map((status) => statusTitle(status).length))
  const countWidth = String(pages.length).length
  const percentWidth = `${PERCENT}%`.length
  for (const status of visibleStatuses(pages)) {
    const count = countOf(pages, status)
    const fraction = pages.length === 0 ? 0 : count / pages.length
    const { filled, empty } = bar(fraction, SUMMARY_BAR_WIDTH)
    const { style } = STATUS_DISPLAY[status]
    console.log(
      INDENT +
        paint(statusTitle(status).padEnd(labelWidth), style, Style.Bold) +
        '  ' +
        String(count).padStart(countWidth) +
        '  ' +
        paint(filled, style) +
        paint(empty, Style.Dim) +
        '  ' +
        paint(`${Math.round(fraction * PERCENT)}%`.padStart(percentWidth), Style.Dim),
    )
  }
  console.log()
}

/** Counts by area (rows) and status (columns), with a total row and column. */
function printAreaTable(pages: PageReviewStatus[]) {
  const statuses = visibleStatuses(pages)
  const countCell = (count: number, style: Style) =>
    count === 0 ? { text: '·', styles: [Style.Dim] } : { text: String(count), styles: [style] }
  const rowFor = (label: string, group: PageReviewStatus[], bold: boolean): TableRow => [
    bold ? { text: label, styles: [Style.Bold] } : label,
    ...statuses.map((status) => countCell(countOf(group, status), STATUS_DISPLAY[status].style)),
    { text: String(group.length), styles: [Style.Bold] },
  ]

  const areaRows = AREA_ORDER.map((area) => ({ area, group: pages.filter((page) => page.area === area) }))
    .filter(({ group }) => group.length > 0)
    .map(({ area, group }) => rowFor(area, group, false))

  console.log(
    table(
      [
        { header: 'Area' },
        ...statuses.map((status) => ({ header: statusTitle(status), align: Align.Right })),
        { header: 'Total', align: Align.Right },
      ],
      [...areaRows, TABLE_SEPARATOR, rowFor('All pages', pages, true)],
    ),
  )
}

function builtFrom(page: PageReviewStatus): string {
  return page.file ? BUILT_FROM.code : BUILT_FROM.dynamicRoute
}

/** Each status's own columns, after Area and Page. */
function detailColumns(status: ReviewStatus): {
  columns: TableColumn[]
  cells: (page: PageReviewStatus) => string[]
} {
  switch (status) {
    case ReviewStatus.Reviewed:
      return {
        columns: [{ header: 'Reviewed on' }, { header: 'Reviewed by' }],
        cells: (page) => [page.review?.reviewedOn ?? '', page.review?.reviewedBy ?? ''],
      }
    case ReviewStatus.Unreviewed:
      return { columns: [{ header: 'Last updated' }], cells: (page) => [page.lastUpdated ?? '–'] }
    case ReviewStatus.Invalid:
      return { columns: [{ header: 'Problem', shrink: true }], cells: (page) => [page.error ?? ''] }
    case ReviewStatus.BuiltInCode:
      return { columns: [{ header: 'Built from' }], cells: (page) => [builtFrom(page)] }
  }
}

/** A heading and a table of the pages with one status, with a line between areas. */
function printStatusTable(pages: PageReviewStatus[], status: ReviewStatus) {
  const group = pages.filter((page) => page.status === status)
  const { style, hint } = STATUS_DISPLAY[status]
  console.log()
  console.log(
    INDENT + paint(`${statusTitle(status)} (${group.length})`, style, Style.Bold) + paint(`  ${hint}`, Style.Dim),
  )
  if (group.length === 0) {
    console.log(paint(`${INDENT}None.`, Style.Dim))
    return
  }

  const { columns, cells } = detailColumns(status)
  const rows: TableRow[] = []
  group.forEach((page, index) => {
    const previous = group[index - 1]
    const firstOfArea = !previous || previous.area !== page.area
    if (previous && firstOfArea) rows.push(TABLE_SEPARATOR)
    rows.push([firstOfArea ? { text: page.area, styles: [Style.Bold] } : '', page.path, ...cells(page)])
  })
  console.log(table([{ header: 'Area' }, { header: 'Page', shrink: true }, ...columns], rows))
}

function printReport(pages: PageReviewStatus[], summaryOnly: boolean) {
  printHeader(pages)
  printStatusBars(pages)
  printAreaTable(pages)
  if (!summaryOnly) {
    visibleStatuses(pages).forEach((status) => printStatusTable(pages, status))
  }
  console.log()
}

// Piping into `head` or `less` closes stdout early: stop quietly rather than crash.
process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EPIPE') process.exit(EXIT_CODE_OK)
  throw error
})

if (!fs.existsSync(SITEMAP_PATH)) {
  console.error(`No sitemap at ${SITEMAP_PATH}. Run \`npm run build\` first, so every page can be listed.`)
  process.exit(EXIT_CODE_NO_BUILD)
}

const pages = collectStatuses()
if (process.argv.includes(JSON_FLAG)) {
  console.log(JSON.stringify(pages, null, JSON_INDENT))
} else {
  printReport(pages, process.argv.includes(SUMMARY_FLAG))
}
