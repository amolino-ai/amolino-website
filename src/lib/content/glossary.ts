import glob from 'fast-glob';
import { readFile } from 'fs/promises';
import matter from 'gray-matter';
import path from 'path';
import { cache } from 'react';
import { z } from 'zod';
import { CONTENT_ROOT, loadYAML } from './loaders';

/** One .mdx file per term in content/glossary; the file name is the term's URL (/glossary/<file name>). */
export const GLOSSARY_PATH = path.join(CONTENT_ROOT, 'glossary');
const GLOSSARY_PAGE_FILE = 'pages/glossary.yaml';
const TERM_FILES = '*.mdx';
const TERM_EXTENSION = '.mdx';

const glossaryTermFrontmatterSchema = z.object({
  title: z.string().min(1),
  /** The one-sentence definition: shown under the term on /glossary and at the top of the term's page. */
  excerpt: z.string().min(1),
  seoTitle: z.string().min(1).optional(),
  seoDescription: z.string().min(1).optional(),
  publishedAt: z.string().min(1),
  lastUpdated: z.string().min(1).optional(),
});

export type GlossaryTermFrontmatter = z.infer<typeof glossaryTermFrontmatterSchema>;

export interface GlossaryTerm extends GlossaryTermFrontmatter {
  slug: string;
}

const glossaryPageContentSchema = z.object({
  metadata: z.object({ title: z.string().min(1), description: z.string().min(1) }),
  listing: z.object({ subheading: z.string().min(1), heading: z.string().min(1), description: z.string().min(1) }),
  term: z.object({ subheading: z.string().min(1), breadcrumbLabel: z.string().min(1), backLabel: z.string().min(1) }),
});

export type GlossaryPageContent = z.infer<typeof glossaryPageContentSchema>;

/** Checks a term file's frontmatter; throws with the file name so a bad term fails the build. */
export function parseGlossaryTerm(slug: string, frontmatter: unknown): GlossaryTerm {
  const result = glossaryTermFrontmatterSchema.safeParse(frontmatter);
  if (!result.success) {
    throw new Error(`Invalid frontmatter in content/glossary/${slug}${TERM_EXTENSION}: ${result.error.message}`);
  }
  return { slug, ...result.data };
}

async function readTermFile(slug: string): Promise<{ term: GlossaryTerm; content: string }> {
  const fileContents = await readFile(path.join(GLOSSARY_PATH, `${slug}${TERM_EXTENSION}`), 'utf8');
  const { data, content } = matter(fileContents);
  return { term: parseGlossaryTerm(slug, data), content };
}

/** Every glossary term, A to Z by term. */
export const getAllGlossaryTerms = cache(async (): Promise<GlossaryTerm[]> => {
  const files = await glob(TERM_FILES, { cwd: GLOSSARY_PATH });
  const terms = await Promise.all(
    files.map(async (file) => (await readTermFile(path.basename(file, TERM_EXTENSION))).term),
  );
  return terms.sort((a, b) => a.title.localeCompare(b.title));
});

/** A term and its MDX body, or null if there is no such term. */
export async function getGlossaryTerm(slug: string): Promise<{ term: GlossaryTerm; content: string } | null> {
  const slugs = new Set((await getAllGlossaryTerms()).map((term) => term.slug));
  return slugs.has(slug) ? readTermFile(slug) : null;
}

/** The glossary's page text, from content/pages/glossary.yaml. */
export const getGlossaryPageContent = cache(async (): Promise<GlossaryPageContent> => {
  const result = glossaryPageContentSchema.safeParse(await loadYAML<unknown>(GLOSSARY_PAGE_FILE));
  if (!result.success) {
    throw new Error(`Invalid glossary text in content/${GLOSSARY_PAGE_FILE}: ${result.error.message}`);
  }
  return result.data;
});

/** The letter a term is listed under on /glossary. */
export function getGlossaryLetter(term: GlossaryTerm): string {
  return term.title.charAt(0).toUpperCase();
}
