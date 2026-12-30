import GithubSlugger from 'github-slugger'

/** The headings of an MDX article, with the ids they get on the page. */

const HEADING_LINE = /^(#{1,6})\s+(.+?)\s*#*\s*$/
const CODE_FENCE = /^\s*(```|~~~)/

export interface ArticleHeading {
  level: number
  text: string
  id: string
}

/** Heading text as rehype-slug sees it: link text kept; components, emphasis and code markers dropped. */
function getHeadingText(markdown: string): string {
  return markdown
    .replace(/<[^>]*\/>/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
}

/**
 * Every heading in document order, with the same ids rehype-slug gives the rendered ones: github-slugger over all of
 * them, so repeated titles get matching -1, -2 suffixes.
 */
export function getArticleHeadings(content: string): ArticleHeading[] {
  const slugger = new GithubSlugger()
  const headings: ArticleHeading[] = []
  let inCodeBlock = false

  for (const line of content.split('\n')) {
    if (CODE_FENCE.test(line)) {
      inCodeBlock = !inCodeBlock
      continue
    }
    const match = inCodeBlock ? null : HEADING_LINE.exec(line)
    if (!match) continue
    const text = getHeadingText(match[2]!)
    headings.push({ level: match[1]!.length, text, id: slugger.slug(text) })
  }
  return headings
}
