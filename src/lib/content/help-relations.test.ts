import { describe, expect, it } from 'vitest'
import { buildHelpRelations, NO_HELP_LINKS, parseHelpArticleLinks } from './help-relations'
import type { HelpArticle, HelpArticleLinks } from './types'

function article(slug: string, links: Partial<HelpArticleLinks> = {}): HelpArticle {
  return {
    slug,
    title: slug,
    excerpt: '',
    publishedAt: '2026-01-01',
    section: slug.split('/')[0],
    links: { ...NO_HELP_LINKS, ...links },
  }
}

/** An article's related slugs as plain sorted lists by section, for easy comparison. */
function related(relations: ReturnType<typeof buildHelpRelations>, slug: string): Record<string, string[]> {
  return Object.fromEntries(
    [...(relations.get(slug) ?? new Map<string, Set<string>>())].map(([section, slugs]) => [section, [...slugs].sort()]),
  )
}

const PAGE = 'pages/opportunity-details'
const CHILD_PAGE = 'pages/opportunity-details/health-indicators'
const CONCEPT = 'concepts/tracking'
const OTHER_CONCEPT = 'concepts/health'
const WORKFLOW = 'how-do-i/estimate-close'

describe('buildHelpRelations', () => {
  it('shows a link at both ends, written once', () => {
    const relations = buildHelpRelations([
      article(PAGE, { concepts: [CONCEPT] }),
      article(CONCEPT, { workflows: [WORKFLOW] }),
      article(WORKFLOW),
    ])

    expect(related(relations, CONCEPT)).toEqual({ pages: [PAGE], 'how-do-i': [WORKFLOW] })
  })

  it('relates a page and a workflow through a concept they share', () => {
    const relations = buildHelpRelations([
      article(PAGE, { concepts: [CONCEPT] }),
      article(CHILD_PAGE, { concepts: [CONCEPT] }),
      article(CONCEPT, { workflows: [WORKFLOW] }),
      article(WORKFLOW),
    ])

    expect(related(relations, PAGE)).toEqual({ concepts: [CONCEPT], 'how-do-i': [WORKFLOW] })
    expect(related(relations, WORKFLOW)).toEqual({ concepts: [CONCEPT], pages: [PAGE, CHILD_PAGE].sort() })
  })

  it("doesn't relate two pages just because they share a concept", () => {
    const relations = buildHelpRelations([
      article(PAGE, { concepts: [CONCEPT] }),
      article(CHILD_PAGE, { concepts: [CONCEPT] }),
      article(CONCEPT),
    ])

    expect(related(relations, PAGE)).toEqual({ concepts: [CONCEPT] })
  })

  it('links articles of the same kind with related:, at both ends', () => {
    const relations = buildHelpRelations([article(CONCEPT, { related: [OTHER_CONCEPT] }), article(OTHER_CONCEPT)])

    expect(related(relations, OTHER_CONCEPT)).toEqual({ concepts: [CONCEPT] })
  })

  it('gives an article with no links no related articles', () => {
    expect(related(buildHelpRelations([article(PAGE)]), PAGE)).toEqual({})
  })

  it.each([
    ['a missing article', [article(PAGE, { concepts: ['concepts/missing'] })], "isn't a help article"],
    ['the wrong kind of article', [article(PAGE, { concepts: [WORKFLOW] }), article(WORKFLOW)], "isn't in content/help/concepts"],
    ['a list the article may not use', [article(WORKFLOW, { concepts: [CONCEPT] }), article(CONCEPT)], 'only articles in content/help/pages can list concepts'],
    ['a related: link to another kind', [article(PAGE, { related: [CONCEPT] }), article(CONCEPT)], "isn't in content/help/pages"],
    ['a link to itself', [article(CONCEPT, { related: [CONCEPT] })], 'lists the article itself'],
    ['a link written at both ends', [article(CONCEPT, { related: [OTHER_CONCEPT] }), article(OTHER_CONCEPT, { related: [CONCEPT] })], 'write it once'],
    ['a list that could not be read', [{ ...article(PAGE), linkError: 'bad list' }], 'bad list'],
  ])('fails the build for %s', (_name, articles, message) => {
    expect(() => buildHelpRelations(articles)).toThrow(message)
  })
})

describe('parseHelpArticleLinks', () => {
  it('reads the lists and treats missing ones as empty', () => {
    expect(parseHelpArticleLinks({ concepts: [CONCEPT] })).toEqual({
      links: { concepts: [CONCEPT], workflows: [], related: [] },
    })
  })

  it('reports a list that is not a list of paths', () => {
    const { links, error } = parseHelpArticleLinks({ workflows: WORKFLOW })

    expect(links).toEqual(NO_HELP_LINKS)
    expect(error).toContain('workflows')
  })
})
