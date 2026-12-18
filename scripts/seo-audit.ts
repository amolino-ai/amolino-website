/**
 * Post-build SEO audit script
 * Validates sitemap, canonical URLs, and robots meta tags
 * Run with: npx tsx scripts/seo-audit.ts
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://amolino.ai';
const BUILD_DIR = '.next/server/app';
const SITEMAP_PATH = path.join(BUILD_DIR, 'sitemap.xml.body');

/** Next's build output: every app route, and every page it rendered at build time. */
const APP_ROUTES_MANIFEST = '.next/app-path-routes-manifest.json';
const PRERENDER_MANIFEST = '.next/prerender-manifest.json';

/** Pages kept out of the sitemap on purpose (they also set robots noindex). */
const EXCLUDED_PATHS = ['/login', '/mdx'];

/** Next's internal routes, such as /_not-found, start with this. */
const INTERNAL_ROUTE_PREFIX = '/_';

/**
 * Dynamic routes that Next renders on each request, so the build doesn't list their pages.
 * For each, the content files that make its pages: one page per .mdx file, at the file's path under `dir`.
 * A new route like this must be added here, or the audit fails, so no page can be missed silently.
 */
const ON_DEMAND_ROUTE_CONTENT: Record<string, { dir: string; urlPrefix: string }> = {
  '/blog/[slug]': { dir: 'content/blog', urlPrefix: '/blog' },
  '/help/[...slug]': { dir: 'content/help', urlPrefix: '/help' },
  '/glossary/[slug]': { dir: 'content/glossary', urlPrefix: '/glossary' },
};
const CONTENT_PAGE_EXTENSION = '.mdx';

interface AuditError {
  type: 'error' | 'warning';
  message: string;
}

const errors: AuditError[] = [];

function error(message: string) {
  errors.push({ type: 'error', message });
}

function warning(message: string) {
  errors.push({ type: 'warning', message });
}

/**
 * Check sitemap for duplicates and excluded pages
 */
function auditSitemap() {
  console.log('\nAuditing sitemap...');

  const urls = readSitemapUrls();
  if (!urls) return;

  // Check for duplicates
  const seen = new Set<string>();
  for (const url of urls) {
    if (seen.has(url)) {
      error(`Duplicate URL in sitemap: ${url}`);
    }
    seen.add(url);
  }

  // Check for pages that shouldn't be in sitemap
  for (const url of urls) {
    const urlPath = url.replace(BASE_URL, '');
    for (const excluded of EXCLUDED_PATHS) {
      if (urlPath === excluded || urlPath.startsWith(excluded + '/')) {
        error(`Excluded page found in sitemap: ${url}`);
      }
    }
  }

  console.log(`  Found ${urls.length} URLs in sitemap`);
}

/** The sitemap's URLs, or null (and an error) if the build didn't write one. */
function readSitemapUrls(): string[] | null {
  if (!fs.existsSync(SITEMAP_PATH)) {
    error('Sitemap not found at ' + SITEMAP_PATH);
    return null;
  }
  const sitemap = fs.readFileSync(SITEMAP_PATH, 'utf-8');
  return sitemap.match(/<loc>(.*?)<\/loc>/g)?.map(m => m.replace(/<\/?loc>/g, '')) || [];
}

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, 'utf-8'));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Route paths ("/blog/[slug]") of every page in the build, from Next's routes manifest. */
function readPageRoutes(): string[] {
  const manifest = readJson(APP_ROUTES_MANIFEST);
  if (!isRecord(manifest)) throw new Error(`Unexpected format in ${APP_ROUTES_MANIFEST}`);
  return Object.entries(manifest)
    .filter(([file]) => file.endsWith('/page'))
    .map(([, route]) => String(route))
    .filter(route => !route.startsWith(INTERNAL_ROUTE_PREFIX));
}

/** The pages each route rendered at build time, from Next's prerender manifest: route -> page paths. */
function readPrerenderedPages(): Map<string, string[]> {
  const manifest = readJson(PRERENDER_MANIFEST);
  if (!isRecord(manifest) || !isRecord(manifest.routes)) {
    throw new Error(`Unexpected format in ${PRERENDER_MANIFEST}`);
  }
  const pagesByRoute = new Map<string, string[]>();
  for (const [pagePath, info] of Object.entries(manifest.routes)) {
    if (!isRecord(info) || typeof info.srcRoute !== 'string') continue;
    pagesByRoute.set(info.srcRoute, [...(pagesByRoute.get(info.srcRoute) ?? []), pagePath]);
  }
  return pagesByRoute;
}

/** One page per content file under dir, e.g. content/help/integrations/hubspot.mdx -> /help/integrations/hubspot. */
function contentPagePaths(dir: string, urlPrefix: string): string[] {
  return fs
    .readdirSync(dir, { recursive: true, encoding: 'utf-8' })
    .filter(file => file.endsWith(CONTENT_PAGE_EXTENSION))
    .map(file => `${urlPrefix}/${file.slice(0, -CONTENT_PAGE_EXTENSION.length).split(path.sep).join('/')}`);
}

/**
 * Check that the sitemap lists every page the site serves, and nothing else.
 * The expected pages come from the build and the content files, not from src/app/sitemap.ts.
 */
function auditSitemapCoverage() {
  console.log('\nAuditing sitemap covers every page...');

  const urls = readSitemapUrls();
  if (!urls) return;
  const inSitemap = new Set(urls.map(url => new URL(url).pathname));

  const prerendered = readPrerenderedPages();
  const expected = new Set<string>();
  for (const route of readPageRoutes()) {
    if (!route.includes('[')) {
      expected.add(route);
    } else if (prerendered.has(route)) {
      prerendered.get(route)!.forEach(page => expected.add(page));
    } else if (ON_DEMAND_ROUTE_CONTENT[route]) {
      const { dir, urlPrefix } = ON_DEMAND_ROUTE_CONTENT[route];
      contentPagePaths(dir, urlPrefix).forEach(page => expected.add(page));
    } else {
      error(`Can't tell which pages ${route} serves: add its content folder to ON_DEMAND_ROUTE_CONTENT in scripts/seo-audit.ts`);
    }
  }
  EXCLUDED_PATHS.forEach(excluded => expected.delete(excluded));

  for (const page of [...expected].sort()) {
    if (!inSitemap.has(page)) error(`Page missing from sitemap: ${page}`);
  }
  for (const page of [...inSitemap].sort()) {
    if (!expected.has(page) && !EXCLUDED_PATHS.includes(page)) error(`Sitemap lists a URL with no page: ${page}`);
  }

  console.log(`  Checked ${expected.size} pages against ${inSitemap.size} sitemap URLs`);
}

/**
 * Check that dynamic routes have generateMetadata with canonical
 */
function auditDynamicRoutes() {
  console.log('\nAuditing dynamic routes for generateMetadata...');

  const appDir = 'src/app';
  const dynamicRoutes = findDynamicRoutes(appDir);

  for (const route of dynamicRoutes) {
    const content = fs.readFileSync(route, 'utf-8');

    // Check for generateMetadata
    if (!content.includes('export async function generateMetadata')) {
      error(`Dynamic route missing generateMetadata: ${route}`);
      continue;
    }

    // Check for canonical in generateMetadata (buildMetadata from @/lib/seo always sets one)
    const usesBuildMetadata = content.includes('buildMetadata(');
    const setsCanonical = content.includes('alternates:') && content.includes('canonical:');
    if (!usesBuildMetadata && !setsCanonical) {
      error(`Dynamic route missing canonical URL: ${route}`);
    }
  }

  console.log(`  Checked ${dynamicRoutes.length} dynamic routes`);
}

/**
 * Find all dynamic route page files ([slug], [...slug], etc.)
 */
function findDynamicRoutes(dir: string): string[] {
  const routes: string[] = [];

  function scan(currentDir: string) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        scan(fullPath);
      } else if (entry.name === 'page.tsx') {
        // Check if any parent directory is a dynamic segment
        if (fullPath.includes('[') && fullPath.includes(']')) {
          routes.push(fullPath);
        }
      }
    }
  }

  scan(dir);
  return routes;
}

/**
 * Check that sensitive pages have noindex
 */
function auditNoIndexPages() {
  console.log('\nAuditing noindex pages...');

  // Prerendered HTML for each page that must stay out of search results
  const noIndexPages = [path.join(BUILD_DIR, 'login.html'), path.join(BUILD_DIR, 'mdx.html')];

  for (const pagePath of noIndexPages) {
    if (!fs.existsSync(pagePath)) {
      warning(`Expected noindex page not found: ${pagePath}`);
      continue;
    }

    const html = fs.readFileSync(pagePath, 'utf-8');
    if (!/<meta name="robots" content="[^"]*noindex/.test(html)) {
      error(`Page should have robots noindex: ${pagePath}`);
    }
  }

  console.log(`  Checked ${noIndexPages.length} pages`);
}

/**
 * Check root layout has metadataBase and canonical
 */
function auditRootLayout() {
  console.log('\nAuditing root layout...');

  const layoutPath = 'src/app/layout.tsx';
  if (!fs.existsSync(layoutPath)) {
    error('Root layout not found');
    return;
  }

  const content = fs.readFileSync(layoutPath, 'utf-8');

  if (!content.includes('metadataBase')) {
    error('Root layout missing metadataBase');
  }

  if (!content.includes('alternates:') || !content.includes('canonical:')) {
    error('Root layout missing default canonical URL');
  }

  console.log('  Root layout checked');
}

// Run all audits
console.log('Running SEO audit...\n');

auditRootLayout();
auditDynamicRoutes();
auditNoIndexPages();
auditSitemap();
auditSitemapCoverage();

// Report results
console.log('\n' + '='.repeat(50));

const errorCount = errors.filter(e => e.type === 'error').length;
const warningCount = errors.filter(e => e.type === 'warning').length;

if (errors.length === 0) {
  console.log('All SEO checks passed.\n');
  process.exit(0);
} else {
  console.log(`\nFound ${errorCount} error(s) and ${warningCount} warning(s):\n`);

  for (const err of errors) {
    const prefix = err.type === 'error' ? 'ERROR' : 'WARN';
    console.log(`  [${prefix}] ${err.message}`);
  }

  console.log('');
  process.exit(errorCount > 0 ? 1 : 0);
}
