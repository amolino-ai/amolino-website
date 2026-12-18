/**
 * What an <Annotation> can link to: a kind of help article, or a glossary term. Kept apart from the loader (which reads files)
 * so client components can import it.
 */
/** Types that link to a help article: `to` is its path after /help/. */
export const HELP_ANNOTATION_TYPES = ['concept', 'page', 'integration', 'workflow'] as const;
export type HelpAnnotationType = (typeof HELP_ANNOTATION_TYPES)[number];

/** The type that links to a glossary term: `to` is its path after /glossary/. */
export const GLOSSARY_ANNOTATION_TYPE = 'glossary';

export const ANNOTATION_TYPES = [...HELP_ANNOTATION_TYPES, GLOSSARY_ANNOTATION_TYPE] as const;
export type AnnotationType = (typeof ANNOTATION_TYPES)[number];

/** Everything the annotation's link and popup show, worked out on the server from the linked article. */
export interface ResolvedAnnotation {
  type: AnnotationType;
  href: string;
  title: string;
  typeLabel: string;
  summary: string;
  updated: string;
  labels: { summary: string; updated: string };
}
