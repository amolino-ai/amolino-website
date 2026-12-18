import { describe, expect, it } from 'vitest'
import { getAllGlossaryTerms, getGlossaryLetter, getGlossaryPageContent, getGlossaryTerm, parseGlossaryTerm } from './glossary'

const VALID_FRONTMATTER = { title: 'Pipeline', excerpt: 'The deals a team is working.', publishedAt: '2026-12-18' }

describe('parseGlossaryTerm', () => {
  it('reads a term with the required fields', () => {
    expect(parseGlossaryTerm('pipeline', VALID_FRONTMATTER)).toEqual({ slug: 'pipeline', ...VALID_FRONTMATTER })
  })

  it('names the file when a required field is missing', () => {
    expect(() => parseGlossaryTerm('pipeline', { ...VALID_FRONTMATTER, excerpt: undefined })).toThrow(
      'content/glossary/pipeline.mdx',
    )
  })
})

describe('glossary content', () => {
  it('loads every term in content/glossary, A to Z', async () => {
    const terms = await getAllGlossaryTerms()

    expect(terms.map((term) => term.slug)).toContain('sales-opportunity')
    expect(terms.map((term) => term.title)).toEqual([...terms.map((term) => term.title)].sort((a, b) => a.localeCompare(b)))
  })

  it('returns a term with its body, and null for an unknown term', async () => {
    const found = await getGlossaryTerm('sales-opportunity')

    expect(found?.term.title).toBe('Sales opportunity')
    expect(found?.content).toContain('## What an opportunity records')
    expect(await getGlossaryTerm('no-such-term')).toBeNull()
  })

  it('lists a term under the capital of its first letter', async () => {
    const found = await getGlossaryTerm('sales-opportunity')
    expect(found && getGlossaryLetter(found.term)).toBe('S')
  })

  it('loads the page text from content/pages/glossary.yaml', async () => {
    const content = await getGlossaryPageContent()
    expect(content.listing.subheading).toBe('Glossary')
  })
})
