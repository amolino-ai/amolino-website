import fs from 'fs'
import matter from 'gray-matter'
import yaml from 'js-yaml'
import path from 'path'
import { z } from 'zod'
import { NOINDEX_PATHS } from '../seo/noindex-paths'
import { allContentPages, type ContentPage } from './content-routes'
import { getPageReviewStatus, type PageReviewStatus } from './review-status'

/** Stands for one page's name, in both the URL and the YAML file of a YAML_PAGE_FILES row. */
export const SLUG_PLACEHOLDER = '[slug]'

const PAGES_CONTENT_DIR = 'content'
const APP_DIR = 'src/app'
const APP_MDX_PAGE = 'page.mdx'
const MDX_EXTENSION = '.mdx'
const YAML_EXTENSION = '.yaml'

/**
 * The YAML file that holds each YAML page's review (reviewedOn and reviewedBy at its top level), relative
 * to content/. A page built from several YAML files keeps its review in its main file.
 *
 * A row with [slug] covers every YAML file in that folder that no other row names, e.g.
 * /benefits/[slug] -> pages/benefits/[slug].yaml gives /benefits/win-more-deals -> pages/benefits/win-more-deals.yaml.
 *
 * Pages that aren't listed and aren't MDX are built in code: /benefits, /company, /demo, /help, /login and
 * /resources/frameworks/qualification.
 */
export const YAML_PAGE_FILES: Record<string, string> = {
  '/': 'pages/home/hero.yaml',
  '/pricing': 'pages/pricing.yaml',
  '/security': 'pages/security/hero.yaml',
  '/blog': 'pages/blog.yaml',
  '/glossary': 'pages/glossary.yaml',
  '/features': 'pages/features/overview.yaml',
  '/features/accurate-forecasting/[slug]': 'pages/features/accurate-forecasting/[slug].yaml',
  '/features/close-deals-faster/[slug]': 'pages/features/close-deals-faster/[slug].yaml',
  '/features/win-more-deals/[slug]': 'pages/features/win-more-deals/[slug].yaml',
  '/product/[slug]': 'pages/features/[slug].yaml',
  '/benefits/[slug]': 'pages/benefits/[slug].yaml',
  '/use-cases': 'pages/use-cases/overview.yaml',
  '/use-cases/[slug]': 'pages/use-cases/[slug].yaml',
  '/learn/amolino-vs-hubspot': 'pages/learn/amolino-vs-hubspot.yaml',
  '/resources': 'pages/resources/overview.yaml',
  '/resources/guides': 'pages/resources/guides.yaml',
  '/resources/guides/qbrs': 'pages/qbr-guide/page.yaml',
  '/resources/frameworks': 'pages/resources/frameworks.yaml',
  '/resources/frameworks/crm-pipeline-design': 'pages/resources/crm-pipeline-design.yaml',
}

/** Every YAML page, one per row of YAML_PAGE_FILES, with each [slug] row expanded to its files. */
export function yamlPages(): ContentPage[] {
  const named = new Set(Object.values(YAML_PAGE_FILES).filter((file) => !file.includes(SLUG_PLACEHOLDER)))
  return Object.entries(YAML_PAGE_FILES).flatMap(([pagePath, file]) => {
    if (!file.includes(SLUG_PLACEHOLDER)) {
      return [{ path: pagePath, file: path.join(PAGES_CONTENT_DIR, file) }]
    }
    const folder = path.dirname(file)
    return fs
      .readdirSync(path.join(PAGES_CONTENT_DIR, folder))
      .filter((name) => name.endsWith(YAML_EXTENSION) && !named.has(path.join(folder, name)))
      .map((name) => {
        const slug = name.slice(0, -YAML_EXTENSION.length)
        return {
          path: pagePath.replace(SLUG_PLACEHOLDER, slug),
          file: path.join(PAGES_CONTENT_DIR, file.replace(SLUG_PLACEHOLDER, slug)),
        }
      })
  })
}

/** Every page.mdx in src/app, e.g. src/app/company/privacy/page.mdx -> /company/privacy, except noindex leftovers like /mdx. */
export function appMdxPages(): ContentPage[] {
  return fs
    .readdirSync(APP_DIR, { recursive: true, encoding: 'utf-8' })
    .filter((file) => path.basename(file) === APP_MDX_PAGE)
    .map((file) => {
      const folder = path.dirname(file).split(path.sep).join('/')
      return { path: folder === '.' ? '/' : `/${folder}`, file: path.join(APP_DIR, file) }
    })
    .filter((page) => !NOINDEX_PATHS.includes(page.path))
}

/** Every page whose content file can hold a review: MDX in content/ and src/app, and YAML pages. */
export function allReviewablePages(): ContentPage[] {
  return [...allContentPages(), ...appMdxPages(), ...yamlPages()]
}

/** A YAML file's top level, when it's a mapping of keys to values. */
const yamlMappingSchema = z.record(z.string(), z.unknown())

/**
 * The fields a page's review is read from: an MDX file's frontmatter, or a YAML file's top level.
 * Null when an MDX file has no frontmatter block, or a YAML file isn't a mapping.
 */
export function readReviewFields(file: string): Record<string, unknown> | null {
  const source = fs.readFileSync(file, 'utf-8')
  if (file.endsWith(MDX_EXTENSION)) {
    return matter.test(source) ? matter(source).data : null
  }
  const parsed = yamlMappingSchema.safeParse(yaml.load(source))
  return parsed.success ? parsed.data : null
}

/**
 * The review status of every page with a content file, by URL path. A file without review fields
 * (or without frontmatter) counts as not reviewed.
 */
export function getPageReviewsByPath(): Record<string, PageReviewStatus> {
  return Object.fromEntries(
    allReviewablePages().map((page) => [page.path, getPageReviewStatus(page, readReviewFields(page.file) ?? {})]),
  )
}
