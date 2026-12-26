import { describe, expect, it } from 'vitest'
import { buildHelpArticleTree, getHelpSectionTitle, getHelpSections, getRelatedHelpArticles } from './help'
import { NO_HELP_LINKS } from './help-relations'
import type { HelpArticle, HelpArticleNode } from './types'

describe('getHelpSectionTitle', () => {
  it('uses the display name from content/help/sections.yaml when there is one', async () => {
    expect(await getHelpSectionTitle('how-do-i')).toBe('How do I...?')
  })

  it('otherwise capitalises the folder name', async () => {
    expect(await getHelpSectionTitle('concepts')).toBe('Concepts')
    expect(await getHelpSectionTitle('integrations')).toBe('Integrations')
  })
})

function article(slug: string, order: number, title = slug): HelpArticle {
  const [section, subsection] = slug.split('/')
  return { slug, title, excerpt: '', publishedAt: '2026-01-01', section, subsection, order, links: NO_HELP_LINKS }
}

/** The tree as nested slugs, so a test can compare the whole shape at once. */
interface SlugTree {
  slug: string
  children: SlugTree[]
}

function slugTree(nodes: HelpArticleNode[]): SlugTree[] {
  return nodes.map((node) => ({ slug: node.article.slug, children: slugTree(node.children) }))
}

describe('buildHelpArticleTree', () => {
  it('nests an article under the article whose URL sits above it', () => {
    const tree = buildHelpArticleTree([
      article('pages/opportunity-details/health-indicators', 2),
      article('pages/opportunity-details', 1),
    ])

    expect(slugTree(tree)).toEqual([
      {
        slug: 'pages/opportunity-details',
        children: [{ slug: 'pages/opportunity-details/health-indicators', children: [] }],
      },
    ])
  })

  it('skips folders that have no article of their own', () => {
    const tree = buildHelpArticleTree([
      article('pages/dashboard/forecast', 1),
      article('pages/dashboard/forecast/forecast-targets', 1),
      article('integrations/microsoft/admin-permissions', 1),
    ])

    expect(slugTree(tree)).toEqual([
      { slug: 'integrations/microsoft/admin-permissions', children: [] },
      {
        slug: 'pages/dashboard/forecast',
        children: [{ slug: 'pages/dashboard/forecast/forecast-targets', children: [] }],
      },
    ])
  })

  it('nests as deep as the URLs go', () => {
    const tree = buildHelpArticleTree([
      article('pages/a', 1),
      article('pages/a/b', 1),
      article('pages/a/b/c', 1),
    ])

    expect(slugTree(tree)).toEqual([
      { slug: 'pages/a', children: [{ slug: 'pages/a/b', children: [{ slug: 'pages/a/b/c', children: [] }] }] },
    ])
  })

  it('puts each level in reading order: by order, then by title', () => {
    const tree = buildHelpArticleTree([
      article('pages/parent', 1),
      article('pages/parent/third', 3),
      article('pages/parent/second-b', 2, 'B'),
      article('pages/parent/second-a', 2, 'A'),
    ])

    expect(tree[0].children.map((node) => node.article.slug)).toEqual([
      'pages/parent/second-a',
      'pages/parent/second-b',
      'pages/parent/third',
    ])
  })
})

describe('getHelpSections', () => {
  it('lists sections in the tab order of content/help/sections.yaml, with their icons', async () => {
    const sections = await getHelpSections()

    expect(sections.map((section) => [section.slug, section.icon])).toEqual([
      ['pages', 'window'],
      ['concepts', 'light-bulb'],
      ['how-do-i', 'question-mark-circle'],
      ['integrations', 'puzzle-piece'],
    ])
  })

  it('includes every article in its section tree exactly once', async () => {
    const countNodes = (nodes: HelpArticleNode[]): number =>
      nodes.reduce((total, node) => total + 1 + countNodes(node.children), 0)

    for (const section of await getHelpSections()) {
      expect(countNodes(section.tree)).toBe(section.articles.length)
    }
  })
})

describe('getRelatedHelpArticles', () => {
  const boxes = async (slug: string) =>
    (await getRelatedHelpArticles(slug)).map((group) => [group.title, group.articles.map((a) => a.slug)])

  it('shows a page its related pages, its concepts, and the workflows of those concepts', async () => {
    expect(await boxes('pages/opportunity-details')).toEqual([
      ['Related pages', ['pages/dashboard/forecast/opportunities-and-filters']],
      ['Related concepts', ['concepts/how-amolino-tracks-sales-opportunities']],
      [
        'Related workflows',
        ['how-do-i/estimate-when-an-opportunity-will-close', 'how-do-i/get-up-to-speed-on-an-opportunity'],
      ],
    ])
  })

  it('shows a concept the pages that use it and its workflows', async () => {
    expect(await boxes('concepts/how-amolino-tracks-sales-opportunities')).toEqual([
      [
        'Related pages',
        [
          'pages/opportunity-details',
          'pages/opportunity-details/health-indicators/blockers',
          'pages/opportunity-details/compass-tab',
          'pages/dashboard/forecast/understanding-the-forecast-chart',
          'pages/opportunity-details/health-indicators/competitors',
          'pages/opportunity-details/health-indicators/activity',
          'pages/opportunity-details/people-tab',
          'pages/dashboard/forecast/opportunities-and-filters',
          'pages/opportunity-details/health-indicators',
          'pages/opportunity-details/core-properties',
          'pages/opportunity-details/summary',
          'pages/opportunity-details/weekly-highlights',
        ],
      ],
      [
        'Related concepts',
        [
          'concepts/opportunity-health-rating',
          'concepts/monitoring-data-sources',
          'concepts/opportunity-strategies',
          'concepts/sales-chain',
        ],
      ],
      [
        'Related workflows',
        ['how-do-i/estimate-when-an-opportunity-will-close', 'how-do-i/get-up-to-speed-on-an-opportunity'],
      ],
    ])
  })

  it('shows a concept the concepts that list it as related, written at one end only', async () => {
    expect(await boxes('concepts/opportunity-health-rating')).toEqual([
      [
        'Related pages',
        [
          'pages/opportunity-details/health-indicators/health-rating',
          'pages/opportunity-details/health-indicators',
          'pages/opportunity-details/health-summary',
        ],
      ],
      ['Related concepts', ['concepts/how-amolino-tracks-sales-opportunities', 'concepts/monitoring-data-sources']],
      ['Related workflows', ['how-do-i/estimate-when-an-opportunity-will-close']],
    ])
  })

  it('shows a workflow its pages and concepts', async () => {
    expect(await boxes('how-do-i/estimate-when-an-opportunity-will-close')).toEqual([
      [
        'Related pages',
        [
          'pages/opportunity-details',
          'pages/opportunity-details/health-indicators/health-rating',
          'pages/opportunity-details/health-indicators/blockers',
          'pages/opportunity-details/compass-tab',
          'pages/dashboard/forecast/understanding-the-forecast-chart',
          'pages/opportunity-details/health-indicators/competitors',
          'pages/opportunity-details/health-indicators/activity',
          'pages/opportunity-details/people-tab',
          'pages/dashboard/forecast/opportunities-and-filters',
          'pages/opportunity-details/health-indicators',
          'pages/opportunity-details/core-properties',
          'pages/opportunity-details/summary',
          'pages/opportunity-details/health-summary',
          'pages/opportunity-details/weekly-highlights',
        ],
      ],
      ['Related concepts', ['concepts/how-amolino-tracks-sales-opportunities', 'concepts/opportunity-health-rating']],
    ])
  })
})
