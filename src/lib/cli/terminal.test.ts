import { describe, expect, it } from 'vitest'
import { Align, bar, createPaint, renderTable, Style, TABLE_SEPARATOR, truncate } from './terminal'

const plain = createPaint(false)

describe('truncate', () => {
  it('leaves short text alone and cuts long text with an ellipsis', () => {
    expect(truncate('pricing', 10)).toBe('pricing')
    expect(truncate('/help/integrations', 10)).toBe('/help/int…')
  })
})

describe('bar', () => {
  it('fills in proportion, and clamps out-of-range fractions', () => {
    expect(bar(0.5, 4)).toEqual({ filled: '██', empty: '░░' })
    expect(bar(2, 4)).toEqual({ filled: '████', empty: '' })
    expect(bar(-1, 4)).toEqual({ filled: '', empty: '░░░░' })
  })
})

describe('createPaint', () => {
  it('adds ANSI codes only when enabled', () => {
    expect(createPaint(true)('ok', Style.Green)).toBe('\u001b[32mok\u001b[0m')
    expect(plain('ok', Style.Green)).toBe('ok')
  })
})

describe('renderTable', () => {
  it('draws borders, aligns columns and draws separators', () => {
    const table = renderTable(
      [{ header: 'Area' }, { header: 'Count', align: Align.Right }],
      [['Blog', '13'], TABLE_SEPARATOR, [{ text: 'All', styles: [Style.Bold] }, '88']],
      { maxWidth: 80, paint: plain },
    )
    expect(table.split('\n')).toEqual([
      '┌──────┬───────┐',
      '│ Area │ Count │',
      '├──────┼───────┤',
      '│ Blog │    13 │',
      '├──────┼───────┤',
      '│ All  │    88 │',
      '└──────┴───────┘',
    ])
  })

  it('shrinks a shrink column to fit maxWidth', () => {
    const table = renderTable(
      [{ header: 'Page', shrink: true }, { header: 'Updated' }],
      [['/blog/a-very-long-blog-post-slug-that-does-not-fit', '2026-12-18']],
      { maxWidth: 40, paint: plain },
    )
    for (const line of table.split('\n')) expect(line.length).toBeLessThanOrEqual(40)
    expect(table).toContain('…')
  })
})
