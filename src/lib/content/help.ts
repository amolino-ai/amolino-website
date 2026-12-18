import { cache } from 'react';
import { z } from 'zod';
import { getContentFromPath, getMDXContent, getSingleContent, HELP_PATH, loadYAML } from './loaders';
import { DEFAULT_HELP_SECTION_ICON, HELP_SECTION_ICONS } from './types';
import { buildHelpRelations, parseHelpArticleLinks } from './help-relations';
import { parseHelpArticleReview } from './help-review';
import type { HelpArticle, HelpArticleNode, HelpSection, FrontmatterData, RelatedHelpArticles } from './types';

const HELP_SECTIONS_FILE = 'help/sections.yaml';
const SLUG_SEPARATOR = '/';

const helpSectionsSchema = z
  .array(
    z.object({
      slug: z.string().min(1),
      title: z.string().min(1).optional(),
      icon: z.enum(HELP_SECTION_ICONS),
      related_title: z.string().min(1).optional(),
    }),
  )
  .superRefine((sections, ctx) => {
    const seen = new Set<string>();
    sections.forEach((section, index) => {
      if (seen.has(section.slug)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [index, 'slug'], message: `${section.slug} is listed twice` });
      }
      seen.add(section.slug);
    });
  });

type HelpSectionConfig = z.infer<typeof helpSectionsSchema>[number];

/** The Help Center's tab order, titles and icons, from content/help/sections.yaml. */
const getHelpSectionConfigs = cache(async (): Promise<HelpSectionConfig[]> => {
  const result = helpSectionsSchema.safeParse(await loadYAML<unknown>(HELP_SECTIONS_FILE));
  if (!result.success) {
    throw new Error(`Invalid help sections in content/${HELP_SECTIONS_FILE}: ${result.error.message}`);
  }
  return result.data;
});

/** A section's place in the tab order; sections that content/help/sections.yaml doesn't list come last. */
function sectionPosition(configs: HelpSectionConfig[], section: string): number {
  const index = configs.findIndex((config) => config.slug === section);
  return index === -1 ? configs.length : index;
}

/** A help section's display name: its title in content/help/sections.yaml, or its folder name capitalised. */
export async function getHelpSectionTitle(section: string): Promise<string> {
  const config = (await getHelpSectionConfigs()).find((entry) => entry.slug === section);
  return config?.title ?? section.charAt(0).toUpperCase() + section.slice(1);
}

const transformHelpArticle = (slug: string, data: FrontmatterData): HelpArticle => {
  // Extract section and subsection from slug path
  const pathParts = slug.split('/');
  const section = pathParts[0] || '';
  const subsection = pathParts[1] || undefined;
  const { links, error: linkError } = parseHelpArticleLinks(data);
  const { review, error: reviewError } = parseHelpArticleReview(data);

  return {
    slug,
    title: data.title || '',
    excerpt: data.excerpt || '',
    publishedAt: data.publishedAt || new Date().toISOString(),
    seoTitle: data.seoTitle,
    seoDescription: data.seoDescription,
    section,
    subsection,
    order: data.order || 0,
    tags: data.tags || [],
    lastUpdated: data.lastUpdated || data.publishedAt || new Date().toISOString(),
    links,
    linkError,
    review,
    reviewError,
  };
};

/** Reading order within a section, or among an article's children: by `order`, then by title. */
function compareHelpArticles(a: HelpArticle, b: HelpArticle): number {
  if (a.order !== b.order) {
    return (a.order || 0) - (b.order || 0);
  }
  return a.title.localeCompare(b.title);
}

/** The nearest URL above this slug that is itself an article, or undefined if there is none. */
function findParentSlug(slug: string, articleSlugs: ReadonlySet<string>): string | undefined {
  const parts = slug.split(SLUG_SEPARATOR);
  for (let length = parts.length - 1; length > 0; length--) {
    const candidate = parts.slice(0, length).join(SLUG_SEPARATOR);
    if (articleSlugs.has(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

/**
 * Nests articles by URL: an article's parent is the nearest article whose URL sits above its own.
 * A folder without an article of its own (pages/dashboard) adds no level, so its articles join the
 * nearest article above them, or the top level. Each level is in reading order.
 */
export function buildHelpArticleTree(articles: HelpArticle[]): HelpArticleNode[] {
  const articleSlugs = new Set(articles.map((article) => article.slug));
  const nodes = new Map<string, HelpArticleNode>(
    [...articles].sort(compareHelpArticles).map((article) => [article.slug, { article, children: [] }]),
  );
  const roots: HelpArticleNode[] = [];

  for (const node of nodes.values()) {
    const parentSlug = findParentSlug(node.article.slug, articleSlugs);
    const parent = parentSlug === undefined ? undefined : nodes.get(parentSlug);
    (parent ? parent.children : roots).push(node);
  }
  return roots;
}

export async function getAllHelpArticles(): Promise<HelpArticle[]> {
  // Help uses nested structure (**/*.mdx) - supports folder hierarchy
  const articles = await getContentFromPath(HELP_PATH, '**/*.mdx', transformHelpArticle);
  const reviewErrors = articles.filter((article) => article.reviewError);
  if (reviewErrors.length > 0) {
    throw new Error(
      `Invalid review fields in content/help:\n- ${reviewErrors.map((a) => `${a.slug}: ${a.reviewError}`).join('\n- ')}`,
    );
  }
  return articles.sort((a, b) => {
    // Sort by section, then by order, then by title
    if (a.section !== b.section) {
      return a.section.localeCompare(b.section);
    }
    if (a.order !== b.order) {
      return (a.order || 0) - (b.order || 0);
    }
    return a.title.localeCompare(b.title);
  });
}

export async function getHelpArticle(slug: string): Promise<HelpArticle | null> {
  return getSingleContent(HELP_PATH, slug, transformHelpArticle);
}

export async function getHelpArticleContent(slug: string): Promise<string | null> {
  return getMDXContent(HELP_PATH, slug);
}

export async function getHelpSections(): Promise<HelpSection[]> {
  const allArticles = await getAllHelpArticles();
  const sectionsMap = new Map<string, HelpArticle[]>();

  // Group articles by section
  allArticles.forEach((article) => {
    if (!sectionsMap.has(article.section)) {
      sectionsMap.set(article.section, []);
    }
    sectionsMap.get(article.section)!.push(article);
  });

  // Convert to HelpSection array, in the order content/help/sections.yaml lists them; unlisted sections follow by title
  const configs = await getHelpSectionConfigs();
  const sections = await Promise.all(
    Array.from(sectionsMap.entries()).map(async ([slug, articles]) => ({
      title: await getHelpSectionTitle(slug),
      slug,
      icon: configs.find((config) => config.slug === slug)?.icon ?? DEFAULT_HELP_SECTION_ICON,
      articles: articles.sort(compareHelpArticles),
      tree: buildHelpArticleTree(articles),
    })),
  );
  return sections.sort(
    (a, b) => sectionPosition(configs, a.slug) - sectionPosition(configs, b.slug) || a.title.localeCompare(b.title),
  );
}

export async function getHelpArticlesBySection(section: string): Promise<HelpArticle[]> {
  const allArticles = await getAllHelpArticles();
  return allArticles.filter((article) => article.section === section);
}

export async function getHelpArticlesByTag(tag: string): Promise<HelpArticle[]> {
  const allArticles = await getAllHelpArticles();
  return allArticles.filter((article) => article.tags?.includes(tag));
}

export async function getHelpTags(): Promise<string[]> {
  const allArticles = await getAllHelpArticles();
  const tagsSet = new Set<string>();

  allArticles.forEach((article) => {
    article.tags?.forEach((tag) => tagsSet.add(tag));
  });

  return Array.from(tagsSet).sort();
}

/** Every article's related links, both ends, checked once per build; invalid links throw and fail the build. */
const getHelpRelations = cache(async () => buildHelpRelations(await getAllHelpArticles()));

/**
 * The related-link boxes for an article: one per section that has related articles, in tab order,
 * titled from content/help/sections.yaml (related_title), each box in reading order.
 */
export async function getRelatedHelpArticles(slug: string): Promise<RelatedHelpArticles[]> {
  const [relations, articles, configs] = await Promise.all([
    getHelpRelations(),
    getAllHelpArticles(),
    getHelpSectionConfigs(),
  ]);
  const bySlug = new Map(articles.map((article) => [article.slug, article]));
  const bySection = relations.get(slug) ?? new Map<string, Set<string>>();

  return Promise.all(
    [...bySection.entries()]
      .sort(([a], [b]) => sectionPosition(configs, a) - sectionPosition(configs, b) || a.localeCompare(b))
      .map(async ([section, slugs]) => ({
        section,
        title:
          configs.find((config) => config.slug === section)?.related_title ?? (await getHelpSectionTitle(section)),
        articles: [...slugs]
          .map((related) => bySlug.get(related))
          .filter((article): article is HelpArticle => article !== undefined)
          .sort(compareHelpArticles),
      })),
  );
}
