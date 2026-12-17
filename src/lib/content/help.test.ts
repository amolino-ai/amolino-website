import { describe, expect, it } from 'vitest'
import { getHelpSectionTitle } from './help'

describe('getHelpSectionTitle', () => {
  it('uses the display name from content/help/sections.yaml when there is one', async () => {
    expect(await getHelpSectionTitle('how-do-i')).toBe('How do I...?')
  })

  it('otherwise capitalises the folder name', async () => {
    expect(await getHelpSectionTitle('concepts')).toBe('Concepts')
    expect(await getHelpSectionTitle('integrations')).toBe('Integrations')
  })
})
