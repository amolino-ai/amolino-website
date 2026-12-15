import glob from 'fast-glob';
import type { MetadataRoute } from 'next';
import { getAllBlogPosts, getAllHelpArticles } from '@/lib/content';

const APP_DIR = 'src/app';
const PAGE_FILES = '**/page.{tsx,mdx}';

// Pages kept out of search results (they also set robots noindex).
const EXCLUDED_PATHS = new Set(['/login', '/mdx']);

const DYNAMIC_SEGMENT = /^\[(\.\.\.)?([^\]]+)\]$/;
const ROUTE_GROUP = /^\(.*\)$/;

type RouteParams = Record<string, string | string[]>;

interface PageModule {
  generateStaticParams?: () => Promise<RouteParams[]> | RouteParams[];
}

/** Turns a page file ("features/win-more-deals/[slug]/page.tsx") into its route segments. */
function routeSegments(file: string): string[] {
  return file
    .split('/')
    .slice(0, -1)
    .filter((segment) => !ROUTE_GROUP.test(segment));
}

function isDynamic(segments: string[]): boolean {
  return segments.some((segment) => DYNAMIC_SEGMENT.test(segment));
}

/** Fills a dynamic route's segments with one set of params from its generateStaticParams. */
function fillSegments(segments: string[], params: RouteParams): string {
  const filled = segments.map((segment) => {
    const match = DYNAMIC_SEGMENT.exec(segment);
    if (!match) return segment;
    const value = params[match[2]];
    if (value === undefined) {
      throw new Error(`generateStaticParams for /${segments.join('/')} did not return "${match[2]}"`);
    }
    return Array.isArray(value) ? value.join('/') : value;
  });
  return '/' + filled.join('/');
}

/**
 * Every page in the app: static routes from the file system, plus each dynamic route expanded
 * with its own generateStaticParams, so new pages and content are picked up automatically.
 */
async function getAllPagePaths(): Promise<string[]> {
  const files = await glob(PAGE_FILES, { cwd: APP_DIR });
  const paths: string[] = [];

  for (const file of files) {
    const segments = routeSegments(file);
    if (!isDynamic(segments)) {
      paths.push('/' + segments.join('/'));
      continue;
    }
    const pageModule = (await import(`./${file}`)) as PageModule;
    if (!pageModule.generateStaticParams) {
      throw new Error(`Dynamic route ${file} has no generateStaticParams, so the sitemap cannot list its pages`);
    }
    const allParams = await pageModule.generateStaticParams();
    paths.push(...allParams.map((params) => fillSegments(segments, params)));
  }

  return paths.map((p) => (p === '/' ? '' : p));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.SITE_URL || 'https://amolino.ai';

  const lastModifiedByPath = new Map<string, Date>();
  for (const post of await getAllBlogPosts()) {
    lastModifiedByPath.set(`/blog/${post.slug}`, new Date(post.publishedAt));
  }
  for (const article of await getAllHelpArticles()) {
    lastModifiedByPath.set(`/help/${article.slug}`, new Date(article.lastUpdated ?? article.publishedAt));
  }

  const paths = [...new Set(await getAllPagePaths())]
    .filter((p) => !EXCLUDED_PATHS.has(p))
    .sort();

  return paths.map((p) => {
    const lastModified = lastModifiedByPath.get(p);
    return {
      url: `${baseUrl}${p}`,
      ...(lastModified && { lastModified }),
    };
  });
}
