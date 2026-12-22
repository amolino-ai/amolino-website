/** Small helpers for readable command-line reports: colours, bars and box-drawn tables. */

const ESC = '\u001b['
const RESET = `${ESC}0m`

/** ANSI style codes. */
export enum Style {
  Bold = '1',
  Dim = '2',
  Red = '31',
  Green = '32',
  Yellow = '33',
  Cyan = '36',
}

export type Paint = (text: string, ...styles: Style[]) => string

/** A function that styles text, or leaves it plain when colour is off (not a terminal, or NO_COLOR set). */
export function createPaint(enabled: boolean): Paint {
  return (text, ...styles) => (enabled && styles.length > 0 ? `${ESC}${styles.join(';')}m${text}${RESET}` : text)
}

/** Whether to use colour on stdout: a terminal, and NO_COLOR isn't set (https://no-color.org). */
export function shouldUseColor(): boolean {
  return Boolean(process.stdout.isTTY) && !process.env.NO_COLOR
}

const ELLIPSIS = '…'

/** Shortens text to width, ending it with an ellipsis if it was cut. */
export function truncate(text: string, width: number): string {
  if (text.length <= width) return text
  return width <= ELLIPSIS.length ? ELLIPSIS.slice(0, width) : text.slice(0, width - ELLIPSIS.length) + ELLIPSIS
}

const BAR_FILLED = '█'
const BAR_EMPTY = '░'

/** A bar of `width` characters, filled in proportion to `fraction` (0 to 1). */
export function bar(fraction: number, width: number): { filled: string; empty: string } {
  const filledCount = Math.round(Math.min(Math.max(fraction, 0), 1) * width)
  return { filled: BAR_FILLED.repeat(filledCount), empty: BAR_EMPTY.repeat(width - filledCount) }
}

export enum Align {
  Left = 'left',
  Right = 'right',
}

export interface TableColumn {
  header: string
  align?: Align
  /** This column gets narrower (its cells are cut short) when the table is wider than maxWidth. */
  shrink?: boolean
}

/** A table cell: plain text, or text with styles applied after padding (so widths stay right). */
export type TableCell = string | { text: string; styles: Style[] }

/** A horizontal line between groups of rows. */
export const TABLE_SEPARATOR = 'separator'
export type TableRow = TableCell[] | typeof TABLE_SEPARATOR

/** The narrowest a shrinking column can get. */
const MIN_SHRINK_WIDTH = 12
/** The space either side of a cell's text. */
const CELL_PADDING = ' '
/** Each column adds a border and padding on each side; the table adds one closing border. */
const COLUMN_FRAME_WIDTH = 1 + CELL_PADDING.length * 2
const TABLE_FRAME_WIDTH = 1

const BOX = {
  top: ['┌', '┬', '┐'],
  middle: ['├', '┼', '┤'],
  bottom: ['└', '┴', '┘'],
  horizontal: '─',
  vertical: '│',
} as const

function cellText(cell: TableCell): string {
  return typeof cell === 'string' ? cell : cell.text
}

/** Column widths that fit the content, narrowed (shrink columns only) to fit maxWidth. */
function columnWidths(columns: TableColumn[], rows: TableRow[], maxWidth: number): number[] {
  const widths = columns.map((column, index) =>
    Math.max(
      column.header.length,
      ...rows.map((row) => (row === TABLE_SEPARATOR ? 0 : cellText(row[index] ?? '').length)),
    ),
  )
  let excess = widths.reduce((sum, width) => sum + width + COLUMN_FRAME_WIDTH, TABLE_FRAME_WIDTH) - maxWidth
  columns.forEach((column, index) => {
    if (excess <= 0 || !column.shrink) return
    const narrower = Math.max(MIN_SHRINK_WIDTH, column.header.length, widths[index] - excess)
    excess -= widths[index] - narrower
    widths[index] = narrower
  })
  return widths
}

/** Renders a table with box-drawing borders, a header row and optional separators. */
export function renderTable(
  columns: TableColumn[],
  rows: TableRow[],
  { maxWidth, paint }: { maxWidth: number; paint: Paint },
): string {
  const widths = columnWidths(columns, rows, maxWidth)
  const line = ([left, join, right]: readonly string[]) =>
    paint(
      left + widths.map((width) => BOX.horizontal.repeat(width + CELL_PADDING.length * 2)).join(join) + right,
      Style.Dim,
    )
  const border = paint(BOX.vertical, Style.Dim)

  const renderRow = (cells: TableCell[], headerRow: boolean) =>
    border +
    columns
      .map((column, index) => {
        const cell = cells[index] ?? ''
        const text = truncate(cellText(cell), widths[index])
        const padded = column.align === Align.Right ? text.padStart(widths[index]) : text.padEnd(widths[index])
        const styles = headerRow ? [Style.Bold] : typeof cell === 'string' ? [] : cell.styles
        return CELL_PADDING + paint(padded, ...styles) + CELL_PADDING
      })
      .join(border) +
    border

  return [
    line(BOX.top),
    renderRow(
      columns.map((column) => column.header),
      true,
    ),
    line(BOX.middle),
    ...rows.map((row) => (row === TABLE_SEPARATOR ? line(BOX.middle) : renderRow(row, false))),
    line(BOX.bottom),
  ].join('\n')
}
