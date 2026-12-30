import dayjs from 'dayjs';
import { cache } from 'react';
import { z } from 'zod';
import {
  ANNOTATION_TYPES,
  GLOSSARY_ANNOTATION_TYPE,
  type AnnotationType,
  type HelpAnnotationType,
  type ResolvedAnnotation,
} from './annotation-types';
import { getGlossaryTerm } from './glossary';
import { getArticleHeadings } from './headings';
import { getHelpArticle, getHelpArticleContent } from './help';
import { CONCEPTS_SECTION, INTEGRATIONS_SECTION, PAGES_SECTION, WORKFLOWS_SECTION } from './help-relations';
import { loadYAML } from './loaders';

const ANNOTATIONS_FILE = 'help/annotations.yaml';
const UPDATED_DATE_FORMAT = 'MMM D, YYYY';
const HELP_URL_PREFIX = '/help/';
const GLOSSARY_URL_PREFIX = '/glossary/';
const SECTION_SEPARATOR = '#';

/** The content/help folder each help type of annotation must link into. */
export const ANNOTATION_SECTIONS: Record<HelpAnnotationType, string> = {
  concept: CONCEPTS_SECTION,
  page: PAGES_SECTION,
  integration: INTEGRATIONS_SECTION,
  workflow: WORKFLOWS_SECTION,
};

const annotationTextSchema = z.object({
  types: z.object(
    Object.fromEntries(ANNOTATION_TYPES.map((type) => [type, z.string().min(1)])) as Record<AnnotationType, z.ZodString>,
  ),
  labels: z.object({ summary: z.string().min(1), updated: z.string().min(1) }),
});

/** The popup's text, from content/help/annotations.yaml. */
const getAnnotationText = cache(async () => {
  const result = annotationTextSchema.safeParse(await loadYAML<unknown>(ANNOTATIONS_FILE));
  if (!result.success) {
    throw new Error(`Invalid annotation text in content/${ANNOTATIONS_FILE}: ${result.error.message}`);
  }
  return result.data;
});

/** The linked page's details: a glossary term from content/glossary, or a help article from content/help. */
async function findTarget(
  type: AnnotationType,
  to: string,
): Promise<{ href: string; title: string; summary: string; date: string }> {
  if (type === GLOSSARY_ANNOTATION_TYPE) {
    const found = await getGlossaryTerm(to);
    if (!found) {
      throw new Error(`<Annotation type="glossary" to="${to}"> doesn't match a term in content/glossary`);
    }
    const { term } = found;
    return {
      href: GLOSSARY_URL_PREFIX + term.slug,
      title: term.title,
      summary: term.excerpt,
      date: term.lastUpdated ?? term.publishedAt,
    };
  }

  const [slug = '', sectionId] = to.split(SECTION_SEPARATOR);
  const article = await getHelpArticle(slug);
  if (!article) {
    throw new Error(`<Annotation to="${to}"> doesn't match a help article in content/help`);
  }
  const section = ANNOTATION_SECTIONS[type];
  if (article.section !== section) {
    throw new Error(`<Annotation type="${type}" to="${to}">: a ${type} must be in content/help/${section}`);
  }
  if (sectionId !== undefined) {
    const headings = getArticleHeadings((await getHelpArticleContent(slug)) ?? '');
    if (!headings.some(({ id }) => id === sectionId)) {
      throw new Error(`<Annotation to="${to}">: ${slug} has no section called "${sectionId}"`);
    }
  }
  return {
    href: HELP_URL_PREFIX + to,
    title: article.title,
    summary: article.excerpt,
    date: article.lastUpdated ?? article.publishedAt,
  };
}

/**
 * Looks up what an annotation links to: a help article (concept, page, integration, workflow) or a glossary
 * term. Throws, failing the build, when the type isn't known, the target or its section doesn't exist, or a help
 * article isn't in the folder its type calls for.
 *
 * `type` is unknown because MDX doesn't type-check props: <Annotation>'s props are typed, but an article can
 * still pass any text, so it's checked here.
 */
export async function resolveAnnotation(type: unknown, to: string): Promise<ResolvedAnnotation> {
  const typeResult = z.enum(ANNOTATION_TYPES).safeParse(type);
  if (!typeResult.success) {
    throw new Error(`<Annotation type="${String(type)}"> isn't a known type; use one of: ${ANNOTATION_TYPES.join(', ')}`);
  }
  const annotationType = typeResult.data;
  const [target, text] = await Promise.all([findTarget(annotationType, to), getAnnotationText()]);

  return {
    type: annotationType,
    href: target.href,
    title: target.title,
    typeLabel: text.types[annotationType],
    summary: target.summary,
    updated: dayjs(target.date).format(UPDATED_DATE_FORMAT),
    labels: text.labels,
  };
}
