import { z } from 'zod';
import type { HelpArticle, HelpArticleLinks } from './types';

/**
 * Related links between help articles. Each link is written once, at one end, in the article's frontmatter:
 *
 *   Page ──concepts:──▶ Concept ──workflows:──▶ Workflow
 *   related: links an article to others of its own kind (page ↔ page, concept ↔ concept, ...)
 *
 * Both ends show every link. A page and a workflow are related through a concept they share, so neither
 * lists the other. Everything is checked when the site builds: a link to a missing article, to the wrong
 * kind of article, from the wrong kind of article, or written twice fails the build.
 */

export const PAGES_SECTION = 'pages';
export const CONCEPTS_SECTION = 'concepts';
export const WORKFLOWS_SECTION = 'how-do-i';
export const INTEGRATIONS_SECTION = 'integrations';

/** The frontmatter lists that hold related links. */
export enum HelpLinkKey {
  Concepts = 'concepts',
  Workflows = 'workflows',
  Related = 'related',
}

/** Which kind of article may use each list, and which kind of article its entries must be. */
const LINK_RULES: Record<Exclude<HelpLinkKey, HelpLinkKey.Related>, { from: string; to: string }> = {
  [HelpLinkKey.Concepts]: { from: PAGES_SECTION, to: CONCEPTS_SECTION },
  [HelpLinkKey.Workflows]: { from: CONCEPTS_SECTION, to: WORKFLOWS_SECTION },
};

const helpArticleLinksSchema = z.object({
  [HelpLinkKey.Concepts]: z.array(z.string().min(1)).default([]),
  [HelpLinkKey.Workflows]: z.array(z.string().min(1)).default([]),
  [HelpLinkKey.Related]: z.array(z.string().min(1)).default([]),
});

export const NO_HELP_LINKS: HelpArticleLinks = { concepts: [], workflows: [], related: [] };

/**
 * Reads an article's related-link lists from its frontmatter. Returns an error message instead of
 * throwing, because the content loader skips (rather than reports) an article whose parsing throws.
 */
export function parseHelpArticleLinks(
  frontmatter: Record<string, unknown>,
): { links: HelpArticleLinks; error?: string } {
  const result = helpArticleLinksSchema.safeParse({
    [HelpLinkKey.Concepts]: frontmatter[HelpLinkKey.Concepts],
    [HelpLinkKey.Workflows]: frontmatter[HelpLinkKey.Workflows],
    [HelpLinkKey.Related]: frontmatter[HelpLinkKey.Related],
  });
  if (!result.success) {
    const issues = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    return { links: NO_HELP_LINKS, error: `related links must be lists of article paths (${issues})` };
  }
  return { links: result.data };
}

/** For each article: the slugs of its related articles, by the section they are in. */
export type HelpRelations = Map<string, Map<string, Set<string>>>;

function addLink(relations: HelpRelations, from: HelpArticle, to: HelpArticle) {
  const bySection = relations.get(from.slug) ?? new Map<string, Set<string>>();
  const slugs = bySection.get(to.section) ?? new Set<string>();
  slugs.add(to.slug);
  bySection.set(to.section, slugs);
  relations.set(from.slug, bySection);
}

function relatedIn(relations: HelpRelations, slug: string, section: string): string[] {
  return [...(relations.get(slug)?.get(section) ?? [])];
}

/** Checks every article's links and works out both ends of each, plus pages and workflows that share a concept. */
export function buildHelpRelations(articles: HelpArticle[]): HelpRelations {
  const bySlug = new Map(articles.map((article) => [article.slug, article]));
  const errors: string[] = [];
  const written = new Map<string, string>();
  const direct: HelpRelations = new Map();

  const link = (from: HelpArticle, key: HelpLinkKey, target: string, expectedSection: string) => {
    const to = bySlug.get(target);
    if (!to) {
      errors.push(`${from.slug}: ${key} lists "${target}", which isn't a help article`);
      return;
    }
    if (to.slug === from.slug) {
      errors.push(`${from.slug}: ${key} lists the article itself`);
      return;
    }
    if (to.section !== expectedSection) {
      errors.push(`${from.slug}: ${key} lists "${target}", which isn't in content/help/${expectedSection}`);
      return;
    }
    const pair = [from.slug, to.slug].sort().join(' ↔ ');
    const earlier = written.get(pair);
    if (earlier) {
      errors.push(`${from.slug}: the link to "${target}" is already written in ${earlier}; write it once`);
      return;
    }
    written.set(pair, from.slug);
    addLink(direct, from, to);
    addLink(direct, to, from);
  };

  for (const article of articles) {
    if (article.linkError) {
      errors.push(`${article.slug}: ${article.linkError}`);
      continue;
    }
    for (const [key, rule] of Object.entries(LINK_RULES) as [keyof typeof LINK_RULES, { from: string; to: string }][]) {
      const targets = article.links[key];
      if (targets.length > 0 && article.section !== rule.from) {
        errors.push(`${article.slug}: only articles in content/help/${rule.from} can list ${key}`);
        continue;
      }
      targets.forEach((target) => link(article, key, target, rule.to));
    }
    article.links.related.forEach((target) => link(article, HelpLinkKey.Related, target, article.section));
  }

  if (errors.length > 0) {
    throw new Error(`Invalid related links in content/help:\n- ${errors.join('\n- ')}`);
  }

  // A page and a workflow are related when the page lists a concept that lists the workflow.
  const relations: HelpRelations = new Map(
    [...direct].map(([slug, bySection]) => [slug, new Map([...bySection].map(([s, slugs]) => [s, new Set(slugs)]))]),
  );
  for (const page of articles.filter((article) => article.section === PAGES_SECTION)) {
    for (const concept of relatedIn(direct, page.slug, CONCEPTS_SECTION)) {
      for (const workflowSlug of relatedIn(direct, concept, WORKFLOWS_SECTION)) {
        const workflow = bySlug.get(workflowSlug);
        if (workflow) {
          addLink(relations, page, workflow);
          addLink(relations, workflow, page);
        }
      }
    }
  }
  return relations;
}
