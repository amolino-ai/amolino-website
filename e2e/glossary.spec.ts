/**
 * The glossary: /glossary lists every term from content/glossary, and each term's page shows its definition
 * and links back. Terms and text come from the same loader the pages use, so adding terms doesn't break tests.
 */
import { expect, test } from '@playwright/test'
import { getAllGlossaryTerms, getGlossaryPageContent } from '../src/lib/content/glossary'

const GLOSSARY_PATH = '/glossary'
const PHONE = { width: 375, height: 812 } as const

test('lists every term with its definition, linking to its page', async ({ page }) => {
  const terms = await getAllGlossaryTerms()
  await page.goto(GLOSSARY_PATH)

  for (const term of terms) {
    const link = page.getByRole('link', { name: term.title, exact: true })
    await expect(link).toHaveAttribute('href', `${GLOSSARY_PATH}/${term.slug}`)
    await expect(page.getByText(term.excerpt)).toBeVisible()
  }
})

test("a term's page shows its definition and leads back to the glossary", async ({ page }) => {
  const [term] = await getAllGlossaryTerms()
  const { term: labels } = await getGlossaryPageContent()
  await page.goto(`${GLOSSARY_PATH}/${term.slug}`)

  await expect(page.getByRole('heading', { level: 1, name: term.title })).toBeVisible()
  await expect(page.getByText(term.excerpt).first()).toBeVisible()
  await page.getByRole('link', { name: labels.backLabel }).click()
  await expect(page).toHaveURL(new RegExp(`${GLOSSARY_PATH}$`))
})

test('the glossary and a term page fit a phone without scrolling sideways', async ({ page }) => {
  const [term] = await getAllGlossaryTerms()
  await page.setViewportSize(PHONE)

  for (const path of [GLOSSARY_PATH, `${GLOSSARY_PATH}/${term.slug}`]) {
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
