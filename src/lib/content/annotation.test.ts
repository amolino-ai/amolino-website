import { describe, expect, it } from 'vitest'
import { ANNOTATION_SECTIONS, resolveAnnotation } from './annotation'
import { HELP_ANNOTATION_TYPES } from './annotation-types'
import { getHelpSectionTitle } from './help'

describe('resolveAnnotation', () => {
  it('fills the link and popup from the linked article and content/help/annotations.yaml', async () => {
    const annotation = await resolveAnnotation('concept', 'concepts/how-amolino-tracks-sales-opportunities')

    expect(annotation).toMatchObject({
      type: 'concept',
      href: '/help/concepts/how-amolino-tracks-sales-opportunities',
      title: 'How Amolino tracks sales opportunities',
      typeLabel: 'Concept',
      labels: { summary: 'Summary', updated: 'Updated' },
    })
    expect(annotation.summary.length).toBeGreaterThan(0)
    expect(annotation.updated).toMatch(/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/)
  })

  it('links each type into its own help section', async () => {
    for (const type of HELP_ANNOTATION_TYPES) {
      expect(await getHelpSectionTitle(ANNOTATION_SECTIONS[type])).toBeTruthy()
    }
    await expect(resolveAnnotation('integration', 'integrations/hubspot')).resolves.toMatchObject({ type: 'integration' })
    await expect(resolveAnnotation('workflow', 'how-do-i/estimate-when-an-opportunity-will-close')).resolves.toMatchObject({ type: 'workflow' })
    await expect(resolveAnnotation('page', 'pages/opportunity-details')).resolves.toMatchObject({ type: 'page' })
  })

  it('links to a section of an article', async () => {
    await expect(resolveAnnotation('page', 'pages/strategies#rationale')).resolves.toMatchObject({
      href: '/help/pages/strategies#rationale',
      title: 'Strategies and action plan',
    })
  })

  it('links a glossary term to its page in /glossary', async () => {
    await expect(resolveAnnotation('glossary', 'sales-opportunity')).resolves.toMatchObject({
      type: 'glossary',
      href: '/glossary/sales-opportunity',
      title: 'Sales opportunity',
      typeLabel: 'Glossary term',
    })
  })

  it.each([
    ['an unknown type', 'person', 'concepts/how-amolino-tracks-sales-opportunities', "isn't a known type"],
    ['a missing article', 'concept', 'concepts/no-such-article', "doesn't match a help article"],
    ['a missing section', 'page', 'pages/strategies#no-such-section', 'has no section called "no-such-section"'],
    ['an article of another type', 'integration', 'concepts/how-amolino-tracks-sales-opportunities', 'must be in content/help/integrations'],
    ['a missing glossary term', 'glossary', 'no-such-term', "doesn't match a term in content/glossary"],
    ['a help path given as a glossary term', 'glossary', 'concepts/how-amolino-tracks-sales-opportunities', "doesn't match a term in content/glossary"],
  ])('fails the build for %s', async (_name, type, to, message) => {
    await expect(resolveAnnotation(type, to)).rejects.toThrow(message)
  })
})
