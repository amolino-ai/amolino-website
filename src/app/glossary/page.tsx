import { Container } from '@/components/Container';
import { Link } from '@/components/Link';
import { Heading, Lead, Subheading } from '@/components/Text';
import { getAllGlossaryTerms, getGlossaryLetter, getGlossaryPageContent } from '@/lib/content';
import type { GlossaryTerm } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import type { Metadata } from 'next';

export const dynamic = 'force-static';
export const revalidate = 0;

const GLOSSARY_PATH = '/glossary';

export async function generateMetadata(): Promise<Metadata> {
  const { metadata } = await getGlossaryPageContent();
  return buildMetadata({ path: GLOSSARY_PATH, title: metadata.title, description: metadata.description });
}

/** Terms grouped under their first letter, in A to Z order (the terms arrive sorted). */
function groupByLetter(terms: GlossaryTerm[]): [string, GlossaryTerm[]][] {
  const groups = new Map<string, GlossaryTerm[]>();
  for (const term of terms) {
    const letter = getGlossaryLetter(term);
    groups.set(letter, [...(groups.get(letter) ?? []), term]);
  }
  return [...groups.entries()];
}

export default async function Glossary() {
  const [{ listing }, terms] = await Promise.all([getGlossaryPageContent(), getAllGlossaryTerms()]);

  return (
    <main className="overflow-hidden">
      <Container>
        <Subheading className="mt-16">{listing.subheading}</Subheading>
        <Heading as="h1" className="mt-2">
          {listing.heading}
        </Heading>
        <Lead className="mt-6 max-w-3xl">{listing.description}</Lead>
      </Container>

      <Container className="mt-16 pb-24">
        <div className="max-w-3xl space-y-10">
          {groupByLetter(terms).map(([letter, letterTerms]) => (
            <section key={letter} aria-labelledby={`glossary-${letter}`}>
              <h2
                id={`glossary-${letter}`}
                className="mb-2 border-b border-neutral-200 pb-2 text-xl font-semibold text-neutral-950"
              >
                {letter}
              </h2>
              <ul role="list" className="divide-y divide-neutral-200">
                {letterTerms.map((term) => (
                  <li key={term.slug} className="group relative rounded-md px-3 py-4 transition-colors hover:bg-neutral-50">
                    <Link
                      href={`${GLOSSARY_PATH}/${term.slug}`}
                      className="font-medium text-neutral-950 group-hover:text-primary-700"
                    >
                      <span className="absolute inset-0" />
                      {term.title}
                    </Link>
                    <p className="mt-1 text-sm text-neutral-600">{term.excerpt}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Container>
    </main>
  );
}
