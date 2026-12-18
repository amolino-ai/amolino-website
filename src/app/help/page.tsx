import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { Link } from '@/components/Link';
import { Heading, Lead, Subheading } from '@/components/Text';
import { getHelpSections, getHelpSectionTitle, getHelpTags } from '@/lib/content';
import type { HelpArticle, HelpArticleNode } from '@/lib/content';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { CheckIcon, ChevronUpDownIcon, DocumentTextIcon, TagIcon } from '@heroicons/react/16/solid';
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

async function HelpSections({ selectedSection }: { selectedSection?: string }) {
  const allSections = await getHelpSections();
  const sections = selectedSection
    ? allSections.filter((section) => section.slug === selectedSection)
    : allSections;

  if (sections.length === 0) {
    return <p className="mt-6 text-neutral-500">No help articles found for this section.</p>;
  }

  return (
    <div className="mt-6 max-w-3xl">
      {sections.map((section) => (
        <section key={section.slug} aria-labelledby={`help-section-${section.slug}`} className="mb-12">
          <h2
            id={`help-section-${section.slug}`}
            className="mb-2 border-b border-neutral-200 pb-2 text-xl font-semibold"
          >
            {section.title}
          </h2>
          <HelpArticleTree nodes={section.tree} />
        </section>
      ))}
    </div>
  );
}

async function HelpFilters({
  selectedTag,
  selectedSection,
}: {
  selectedTag?: string;
  selectedSection?: string;
}) {
  const tags = await getHelpTags();

  if (tags.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Menu>
        <MenuButton className="flex items-center justify-between gap-2 font-medium">
          {selectedTag
            ? `Tagged: ${selectedTag}`
            : selectedSection
            ? `Section: ${selectedSection}`
            : 'All topics'}
          <ChevronUpDownIcon className="size-4 fill-neutral-900" />
        </MenuButton>
        <MenuItems
          anchor="bottom start"
          className="max-h-60 min-w-40 overflow-y-auto rounded-lg bg-white p-1 shadow-lg ring-1 ring-neutral-200 [--anchor-gap:6px] [--anchor-offset:-4px] [--anchor-padding:10px]"
        >
          <MenuItem>
            <Link
              href="/help"
              data-selected={selectedTag === undefined ? true : undefined}
              className="group grid grid-cols-[1rem_1fr] items-center gap-2 rounded-md px-2 py-1 data-focus:bg-neutral-950/5"
            >
              <CheckIcon className="hidden size-4 group-data-selected:block" />
              <p className="col-start-2 text-sm/6">All topics</p>
            </Link>
          </MenuItem>
          {tags.map((tag) => (
            <MenuItem key={tag}>
              <Link
                href={`/help?tag=${tag}`}
                data-selected={tag === selectedTag ? true : undefined}
                className="group grid grid-cols-[16px_1fr] items-center gap-2 rounded-md px-2 py-1 data-focus:bg-neutral-950/5"
              >
                <CheckIcon className="hidden size-4 group-data-selected:block" />
                <p className="col-start-2 text-sm/6">{tag}</p>
              </Link>
            </MenuItem>
          ))}
        </MenuItems>
      </Menu>

      <div className="flex gap-2">
        <Button
          variant="outline"
          href={selectedTag || selectedSection ? '/help' : '/help?section=integrations'}
          className="gap-1"
        >
          {selectedTag || selectedSection ? 'View all help' : 'Browse integrations'}
        </Button>
      </div>
    </div>
  );
}

async function FilteredHelpArticles({ tag, section }: { tag?: string; section?: string }) {
  if (!tag) {
    return <HelpSections selectedSection={section} />;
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
  const selectedSection = typeof searchParams.section === 'string' ? searchParams.section : undefined;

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
        <HelpFilters selectedTag={selectedTag} selectedSection={selectedSection} />
        <FilteredHelpArticles tag={selectedTag} section={selectedSection} />
      </Container>

    </main>
  );
}
