import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { HelpSectionTabs } from '@/components/help/HelpSectionTabs';
import { Link } from '@/components/Link';
import { Heading, Lead, Subheading } from '@/components/Text';
import { getHelpSections, getHelpSectionTitle } from '@/lib/content';
import type { HelpArticle, HelpArticleNode } from '@/lib/content';
import { DocumentTextIcon, TagIcon } from '@heroicons/react/16/solid';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getPageMetadata } from '@/lib/seo';

export const dynamic = 'force-static';
export const revalidate = 0;

export const metadata: Metadata = getPageMetadata('/help');

/** One article in a list: its title as a link, with its excerpt below. The whole row is clickable. */
function HelpArticleRow({ article, label }: { article: HelpArticle; label?: ReactNode }) {
  return (
    <div className="group relative flex items-start gap-3 rounded-md px-3 py-3 transition-colors hover:bg-neutral-50">
      <DocumentTextIcon className="mt-1 size-4 flex-shrink-0 text-primary-600" />
      <div className="min-w-0">
        {label && <div className="mb-0.5 text-xs text-neutral-500">{label}</div>}
        <Link href={`/help/${article.slug}`} className="font-medium text-neutral-950 group-hover:text-primary-700">
          <span className="absolute inset-0" />
          {article.title}
        </Link>
        <p className="mt-1 text-sm text-neutral-600">{article.excerpt}</p>
      </div>
    </div>
  );
}

/** A section's articles as a list, with each article's children indented beneath it, to any depth. */
function HelpArticleTree({ nodes, nested = false }: { nodes: HelpArticleNode[]; nested?: boolean }) {
  return (
    <ul role="list" className={nested ? undefined : 'divide-y divide-neutral-200'}>
      {nodes.map((node) => (
        <li key={node.article.slug} className={nested ? undefined : 'py-1'}>
          <HelpArticleRow article={node.article} />
          {node.children.length > 0 && (
            <div className="ml-5 border-l border-neutral-200 pl-3">
              <HelpArticleTree nodes={node.children} nested />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Each section's articles in its own tab, in the order content/help/sections.yaml gives. */
async function HelpSections() {
  const sections = await getHelpSections();

  return (
    <div className="max-w-3xl">
      <HelpSectionTabs
        tabs={sections.map((section) => ({
          slug: section.slug,
          title: section.title,
          icon: section.icon,
          count: section.articles.length,
          panel: <HelpArticleTree nodes={section.tree} />,
        }))}
      />
    </div>
  );
}

async function FilteredHelpArticles({ tag }: { tag?: string }) {
  if (!tag) {
    return <HelpSections />;
  }

  // If we have a tag filter, we'll need to import and use getHelpArticlesByTag
  const { getHelpArticlesByTag } = await import('@/lib/content');
  const articles = await getHelpArticlesByTag(tag);
  const sectionTitles = new Map(
    await Promise.all(articles.map(async (a) => [a.section, await getHelpSectionTitle(a.section)] as const)),
  );

  if (articles.length === 0) {
    return (
      <div className="mt-6 py-12 text-center">
        <TagIcon className="mx-auto size-12 text-neutral-400" />
        <h3 className="mt-4 text-lg font-medium text-neutral-900">No articles found</h3>
        <p className="mt-2 text-neutral-500">
          No help articles are tagged with &ldquo;{tag}&rdquo;. Try browsing all topics or search for something else.
        </p>
        <Button href="/help" variant="outline" className="mt-4">
          Browse all topics
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-6 max-w-3xl">
      <h2 className="mb-2 border-b border-neutral-200 pb-2 text-xl font-semibold">
        Articles tagged with &ldquo;{tag}&rdquo;
      </h2>
      <ul role="list" className="divide-y divide-neutral-200">
        {articles.map((article) => (
          <li key={article.slug} className="py-1">
            <HelpArticleRow
              article={article}
              label={
                <>
                  {sectionTitles.get(article.section)}{' '}
                  {article.subsection && <span className="capitalize">/ {article.subsection.replace(/-/g, ' ')}</span>}
                </>
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function HelpCenter(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const searchParams = await props.searchParams;

  const selectedTag = typeof searchParams.tag === 'string' ? searchParams.tag : undefined;

  return (
    <main className="overflow-hidden">
      <Container>
        <Subheading className="mt-16">Help Center</Subheading>
        <Heading as="h1" className="mt-2">
          Get the help you need.
        </Heading>
        <Lead className="mt-6 max-w-3xl">
          Find guides, tutorials, and documentation to help you get the most out of our platform. Search by topic or
          browse through our organized help sections.
        </Lead>
      </Container>

      <Container className="mt-16 pb-24">
        <FilteredHelpArticles tag={selectedTag} />
      </Container>

    </main>
  );
}
