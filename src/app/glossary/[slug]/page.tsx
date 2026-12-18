import { Breadcrumb } from '@/components/Breadcrumb';
import { Container } from '@/components/Container';
import { Link } from '@/components/Link';
import * as mdxComponents from '@/components/Mdx';
import { Heading, Lead, Subheading } from '@/components/Text';
import { getAllGlossaryTerms, getGlossaryPageContent, getGlossaryTerm } from '@/lib/content';
import { absoluteUrl, buildMetadata, toJsonLdScript } from '@/lib/seo';
import type { JsonLdObject } from '@/lib/seo';
import { ArrowLeftIcon } from '@heroicons/react/16/solid';
import type { Metadata } from 'next';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { notFound } from 'next/navigation';
import remarkGfm from 'remark-gfm';

export const dynamic = 'force-static';
export const revalidate = 0;

const GLOSSARY_PATH = '/glossary';
const SCHEMA_CONTEXT = 'https://schema.org';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const terms = await getAllGlossaryTerms();
  return terms.map((term) => ({ slug: term.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await getGlossaryTerm(slug);
  if (!found) {
    notFound();
  }
  const { term } = found;

  return buildMetadata({
    path: `${GLOSSARY_PATH}/${slug}`,
    title: term.seoTitle ?? term.title,
    description: term.seoDescription ?? term.excerpt,
    type: 'article',
    publishedTime: term.publishedAt,
    modifiedTime: term.lastUpdated,
  });
}

/** The page wraps the body itself, so skip the blog's MDX wrapper (padding, min-height, footer). */
function GlossaryMdxWrapper({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export default async function GlossaryTermPage({ params }: Props) {
  const { slug } = await params;
  const [found, pageContent] = await Promise.all([getGlossaryTerm(slug), getGlossaryPageContent()]);
  if (!found) {
    notFound();
  }
  const { term, content } = found;
  const path = `${GLOSSARY_PATH}/${slug}`;

  // Marks the page as defining one term of the glossary, for search engines.
  const definedTermLd: JsonLdObject = {
    '@context': SCHEMA_CONTEXT,
    '@type': 'DefinedTerm',
    name: term.title,
    description: term.excerpt,
    url: absoluteUrl(path),
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: pageContent.metadata.title,
      url: absoluteUrl(GLOSSARY_PATH),
    },
  };

  return (
    <main className="overflow-hidden">
      <script type="application/ld+json" {...toJsonLdScript(definedTermLd)} />
      <Container>
        <Breadcrumb
          items={[{ label: pageContent.term.breadcrumbLabel, href: GLOSSARY_PATH }, { label: term.title }]}
          className="py-4"
        />
        <article className="mt-12 max-w-3xl pb-24">
          <header className="mb-8 border-b border-neutral-200 pb-8">
            <Subheading>{pageContent.term.subheading}</Subheading>
            <Heading as="h1" className="mt-2">
              {term.title}
            </Heading>
            <Lead className="mt-6">{term.excerpt}</Lead>
          </header>

          <div className="prose prose-lg max-w-none">
            <MDXRemote
              source={content}
              components={{ ...mdxComponents, wrapper: GlossaryMdxWrapper }}
              options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
            />
          </div>

          <div className="mt-12 border-t border-neutral-200 pt-8">
            <Link
              href={GLOSSARY_PATH}
              className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 transition-colors hover:text-primary-800"
            >
              <ArrowLeftIcon className="size-4" />
              {pageContent.term.backLabel}
            </Link>
          </div>
        </article>
      </Container>
    </main>
  );
}
