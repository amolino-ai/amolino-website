import { readFileSync } from 'fs';
import yaml from 'js-yaml';
import type { Metadata } from 'next';
import path from 'path';
import { z } from 'zod';

const CONTENT_ROOT = path.join(process.cwd(), 'content');
const SITE_SEO_FILE = 'seo/site.yaml';
const PAGES_SEO_FILE = 'seo/pages.yaml';

export const SITE_URL = process.env.WEBSITE_URL || 'https://amolino.ai';

/** Search engines truncate titles past roughly this many characters. */
export const TITLE_MAX_LENGTH = 60;
export const TITLE_SEPARATOR = ' | ';

const seoImageSchema = z
  .object({
    url: z.string(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    alt: z.string().optional(),
  })
  .strict();

const siteSeoSchema = z
  .object({
    siteName: z.string(),
    locale: z.string(),
    defaultTitle: z.string(),
    defaultDescription: z.string(),
    defaultImage: seoImageSchema,
    twitterCard: z.enum(['summary', 'summary_large_image']),
    logo: z.string(),
  })
  .strict();

const pageSeoSchema = z
  .object({
    title: z.string(),
    description: z.string(),
    image: z.string().optional(),
    noindex: z.boolean().optional(),
  })
  .strict();

const pagesSeoSchema = z.record(z.string(), pageSeoSchema);

export type SeoImage = z.infer<typeof seoImageSchema>;
export type SiteSeo = z.infer<typeof siteSeoSchema>;
export type PageSeo = z.infer<typeof pageSeoSchema>;

/** Input for building one page's metadata. `path` is the page's URL path, e.g. "/pricing". */
export interface PageSeoInput {
  path: string;
  title: string;
  description: string;
  image?: SeoImage | string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  noindex?: boolean;
}

/**
 * Reads and validates a YAML file under content/. Synchronous so MDX pages can build their
 * `export const metadata` with it. Throws (failing the build) if the file is invalid.
 */
function loadSeoYaml<T>(file: string, schema: z.ZodType<T>): T {
  const raw: unknown = yaml.load(readFileSync(path.join(CONTENT_ROOT, file), 'utf8'));
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid SEO content in content/${file}: ${result.error.message}`);
  }
  return result.data;
}

let siteSeoCache: SiteSeo | null = null;
let pagesSeoCache: Record<string, PageSeo> | null = null;

export function getSiteSeo(): SiteSeo {
  siteSeoCache ??= loadSeoYaml(SITE_SEO_FILE, siteSeoSchema);
  return siteSeoCache;
}

function getPagesSeo(): Record<string, PageSeo> {
  pagesSeoCache ??= loadSeoYaml(PAGES_SEO_FILE, pagesSeoSchema);
  return pagesSeoCache;
}

/** Appends the brand ("<title> | AmolinoAI") unless the title already has it or the result would be too long. */
export function formatTitle(title: string): string {
  const { siteName } = getSiteSeo();
  if (title.toLowerCase().includes(siteName.toLowerCase())) return title;
  const branded = `${title}${TITLE_SEPARATOR}${siteName}`;
  return branded.length <= TITLE_MAX_LENGTH ? branded : title;
}

function toImage(image: SeoImage | string | undefined, fallbackAlt: string): SeoImage {
  if (!image) return getSiteSeo().defaultImage;
  if (typeof image === 'string') return { url: image, alt: fallbackAlt };
  return { ...image, alt: image.alt ?? fallbackAlt };
}

/** Full page metadata: title, description, canonical URL, Open Graph, Twitter card and robots. */
export function buildMetadata(input: PageSeoInput): Metadata {
  const site = getSiteSeo();
  const image = toImage(input.image, input.title);
  const isArticle = input.type === 'article';

  return {
    title: { absolute: formatTitle(input.title) },
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      type: isArticle ? 'article' : 'website',
      url: input.path,
      siteName: site.siteName,
      locale: site.locale,
      title: input.title,
      description: input.description,
      images: [image],
      ...(isArticle && {
        publishedTime: input.publishedTime,
        modifiedTime: input.modifiedTime,
        authors: input.authors,
      }),
    },
    twitter: {
      card: site.twitterCard,
      title: input.title,
      description: input.description,
      images: [image.url],
    },
    ...(input.noindex && { robots: { index: false, follow: false } }),
  };
}

/** Metadata for a page whose title and description live in content/seo/pages.yaml. */
export function getPageMetadata(pagePath: string): Metadata {
  const page = getPagesSeo()[pagePath];
  if (!page) {
    throw new Error(`No SEO entry for "${pagePath}" in content/${PAGES_SEO_FILE}`);
  }
  return buildMetadata({ path: pagePath, ...page });
}
