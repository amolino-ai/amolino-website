import fs from 'fs'
import path from 'path'

/**
 * Routes whose pages are MDX files: one page per .mdx file, at the file's path under `dir`.
 * Next renders these on request, so the build doesn't list their pages; scripts read the files instead.
 */
export const MDX_ROUTE_CONTENT: Record<string, { dir: string; urlPrefix: string }> = {
  '/blog/[slug]': { dir: 'content/blog', urlPrefix: '/blog' },
  '/help/[...slug]': { dir: 'content/help', urlPrefix: '/help' },
  '/glossary/[slug]': { dir: 'content/glossary', urlPrefix: '/glossary' },
}

export const CONTENT_PAGE_EXTENSION = '.mdx'

export interface ContentPage {
  /** The page's URL path, e.g. /help/integrations/hubspot. */
  path: string
  /** The MDX file, relative to the project, e.g. content/help/integrations/hubspot.mdx. */
  file: string
}

/** One page per content file under dir, e.g. content/help/integrations/hubspot.mdx -> /help/integrations/hubspot. */
export function contentPages(dir: string, urlPrefix: string): ContentPage[] {
  return fs
    .readdirSync(dir, { recursive: true, encoding: 'utf-8' })
    .filter((file) => file.endsWith(CONTENT_PAGE_EXTENSION))
    .map((file) => ({
      path: `${urlPrefix}/${file.slice(0, -CONTENT_PAGE_EXTENSION.length).split(path.sep).join('/')}`,
      file: path.join(dir, file),
    }))
}

/** Every MDX page on the site, across all MDX routes. */
export function allContentPages(): ContentPage[] {
  return Object.values(MDX_ROUTE_CONTENT).flatMap(({ dir, urlPrefix }) => contentPages(dir, urlPrefix))
}
