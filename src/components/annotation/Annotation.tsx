import { resolveAnnotation } from '@/lib/content/annotation';
import type { AnnotationType } from '@/lib/content/annotation-types';
import type { ReactNode } from 'react';
import { AnnotationLink } from './AnnotationLink';

export interface AnnotationProps {
  /** What it links to: concept, page, integration or workflow (help articles), or glossary. Sets the icon and its colour. */
  type: AnnotationType;
  /**
   * The page to link to, checked at build time. For a help article, its path after /help/
   * ("integrations/hubspot"), and optionally a section ("pages/strategies#rationale"); for a glossary term, its path after /glossary/ ("sales-opportunity").
   */
  to: string;
  children: ReactNode;
}

/**
 * An annotated link inside a sentence, like the people and companies Amolino mentions in a deal summary:
 * a coloured icon for the kind of article, underlined text, and a card with the article's details on hover.
 *
 *   Connect your CRM with <Annotation type="integration" to="integrations/hubspot">HubSpot</Annotation>.
 *   Each <Annotation type="glossary" to="sales-opportunity">opportunity</Annotation> has a close date.
 */
export async function Annotation({ type, to, children }: AnnotationProps) {
  const annotation = await resolveAnnotation(type, to);
  return <AnnotationLink annotation={annotation}>{children}</AnnotationLink>;
}
