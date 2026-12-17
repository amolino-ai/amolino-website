
import { Container } from '@/components/Container';
import { Link } from '@/components/Link';
import * as mdxComponents from '@/components/Mdx';
import { Screenshot } from '@/components/Screenshot';
import { Heading, Lead, Subheading } from '@/components/Text';
import {
  getHelpArticle,
  getHelpArticleContent,
  getAllHelpArticles,
  getHelpArticlesBySection,
  getHelpSectionTitle,
} from '@/lib/content';
import type { HelpArticle } from '@/lib/content/types';
import { 
  ChevronRightIcon,
  TagIcon,
  ClockIcon,
  ArrowLeftIcon,
} from '@heroicons/react/16/solid';
import { clsx } from 'clsx';
import dayjs from 'dayjs';
import GithubSlugger from 'github-slugger';
import { articleJsonLd, breadcrumbJsonLd, buildMetadata, toJsonLdScript } from '@/lib/seo';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { Fragment } from 'react';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';

interface Props {
  params: Promise<{
    slug: string[]
  }>
}

export const dynamic = 'force-static';
export const revalidate = 0;

export async function generateStaticParams() {
  const articles = await getAllHelpArticles();
  
  return articles.map((article) => ({
    slug: article.slug.split('/'),
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const slug = await resolvedParams.slug.join('/');
  const article = await getHelpArticle(slug);
  
  if (!article) {
    return {
      title: 'Article Not Found',
    };
  }

  return buildMetadata({
    path: `/help/${slug}`,
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt,
    type: 'article',
    publishedTime: article.publishedAt,
    modifiedTime: article.lastUpdated,
  });
}

interface BreadcrumbItem {
  label: string;
  href?: string;
  /** Folder names are lower case, so they're shown capitalised; the section's display name is shown as written. */
  capitalize: boolean;
}

/**
 * One crumb per folder in the article's path, then the article itself.
 * The first folder links to its section on /help; deeper folders link to the article
 * of the same name if there is one (e.g. pages/dashboard/forecast.mdx).
 */
async function getBreadcrumbItems(article: HelpArticle): Promise<BreadcrumbItem[]> {
  const folders = article.slug.split('/').slice(0, -1);
  const articleSlugs = new Set((await getAllHelpArticles()).map((a) => a.slug));
  const sectionTitle = await getHelpSectionTitle(article.section);

  return folders.map((folder, index) => {
    if (index === 0) {
      return { label: sectionTitle, href: `/help?section=${folder}`, capitalize: false };
    }
    const label = folder.replace(/-/g, ' ');
    const folderPath = folders.slice(0, index + 1).join('/');
    return { label, href: articleSlugs.has(folderPath) ? `/help/${folderPath}` : undefined, capitalize: true };
  });
}

async function Breadcrumb({ article }: { article: HelpArticle }) {
  const items = await getBreadcrumbItems(article);

  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-neutral-600 mb-8">
      <Link href="/help" className="hover:text-neutral-900 transition-colors">
        Help Center
      </Link>
      {items.map((item) => (
        <Fragment key={item.label}>
          <ChevronRightIcon className="size-4 text-neutral-400" />
          {item.href ? (
            <Link
              href={item.href}
              className={clsx('hover:text-neutral-900 transition-colors', item.capitalize && 'capitalize')}
            >
              {item.label}
            </Link>
          ) : (
            <span className={clsx(item.capitalize && 'capitalize')}>{item.label}</span>
          )}
        </Fragment>
      ))}
      <ChevronRightIcon className="size-4 text-neutral-400" />
      <span aria-current="page" className="text-neutral-900">
        {article.title}
      </span>
    </nav>
  );
}

async function RelatedArticles({ article }: { article: HelpArticle }) {
  // Get other articles from the same section
  const sectionArticles = await getHelpArticlesBySection(article.section);
  const relatedArticles = sectionArticles
    .filter(a => a.slug !== article.slug)
    .slice(0, 3);

  if (relatedArticles.length === 0) {
    return null;
  }

  return (
    <div className="mt-16 border-t border-neutral-200 pt-16">
      <h2 className="text-xl font-semibold mb-6">Related Articles</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {relatedArticles.map((relatedArticle) => (
          <div
            key={relatedArticle.slug}
            className="relative flex flex-col rounded-lg bg-neutral-50 p-6 hover:bg-neutral-100 transition-colors"
          >
            <h3 className="text-base font-medium leading-6">
              <Link href={`/help/${relatedArticle.slug}`}>
                <span className="absolute inset-0" />
                {relatedArticle.title}
              </Link>
            </h3>
            <p className="mt-2 text-sm text-neutral-600 line-clamp-2">
              {relatedArticle.excerpt}
            </p>
            
            {relatedArticle.tags && relatedArticle.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {relatedArticle.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-white text-neutral-700 text-xs rounded-md"
                  >
                    <TagIcon className="size-3" />
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const TOC_MIN_LEVEL = 2;
const TOC_MAX_LEVEL = 3;
const HEADING_LINE = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const CODE_FENCE = /^\s*(```|~~~)/;

interface TocHeading {
  level: number;
  text: string;
  id: string;
}

/** Heading text as rehype-slug sees it: link text kept, emphasis and code markers dropped. */
function stripInlineMarkdown(text: string): string {
  return text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '');
}

/**
 * Builds the table of contents with the same IDs rehype-slug gives the rendered headings:
 * github-slugger over every heading in document order, so repeated titles get matching -1, -2 suffixes.
 */
function getTocHeadings(content: string): TocHeading[] {
  const slugger = new GithubSlugger();
  const headings: TocHeading[] = [];
  let inCodeBlock = false;

  for (const line of content.split('\n')) {
    if (CODE_FENCE.test(line)) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    const match = inCodeBlock ? null : HEADING_LINE.exec(line);
    if (!match) continue;

    const level = match[1].length;
    const text = stripInlineMarkdown(match[2]);
    const id = slugger.slug(text);
    if (level >= TOC_MIN_LEVEL && level <= TOC_MAX_LEVEL) {
      headings.push({ level, text, id });
    }
  }
  return headings;
}

async function TableOfContents({ content }: { content: string }) {
  const headings = getTocHeadings(content);

  if (headings.length === 0) {
    return null;
  }

  return (
    <div className="lg:sticky lg:top-8">
      <div className="rounded-lg bg-neutral-50 p-6">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">
          On this page
        </h3>
        <nav className="space-y-1">
          {headings.map((heading, index) => (
            <a
              key={index}
              href={`#${heading.id}`}
              className={clsx(
                'block text-sm hover:text-neutral-900 transition-colors',
                heading.level === TOC_MIN_LEVEL ? 'text-neutral-700' : 'text-neutral-600 pl-4',
              )}
            >
              {heading.text}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}

/** The page already provides the article layout, so skip the blog's MDX wrapper (padding, min-height, footer). */
function HelpMdxWrapper({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export default async function HelpArticlePage({ params }: Props) {
  const resolvedParams = await params;
  const slug = await resolvedParams.slug.join('/');
  const article = await getHelpArticle(slug);
  const content = await getHelpArticleContent(slug);
  
  if (!article || !content) {
    notFound();
  }
  
  const crumbs = await getBreadcrumbItems(article);
  const sectionTitle = await getHelpSectionTitle(article.section);
  const jsonLd = articleJsonLd({
    type: 'TechArticle',
    path: `/help/${slug}`,
    headline: article.title,
    description: article.seoDescription ?? article.excerpt,
    datePublished: article.publishedAt,
    dateModified: article.lastUpdated,
  });
  const breadcrumbLd = breadcrumbJsonLd([
    { label: 'Help Center', href: '/help' },
    ...crumbs.map((crumb) => ({ label: crumb.label, href: crumb.href })),
    { label: article.title },
  ]);

  return (
    <main className="overflow-hidden">
      <script type="application/ld+json" {...toJsonLdScript(jsonLd)} />
      <script type="application/ld+json" {...toJsonLdScript(breadcrumbLd)} />
      <Container>
        <div className="mt-16">
          <Breadcrumb article={article} />
          
          <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
            <article>
              <header className="mb-8">
                <Subheading className="mb-4">Help Article</Subheading>
                <Heading as="h1" className="mb-4">
                  {article.title}
                </Heading>
                <Lead className="mb-6">
                  {article.excerpt}
                </Lead>
                
                <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-600 border-b border-neutral-200 pb-6">
                  <div className="flex items-center gap-1">
                    <ClockIcon className="size-4" />
                    <span>
                      Last updated {dayjs(article.lastUpdated).format('MMMM D, YYYY')}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <span>Section:</span>
                    <Link 
                      href={`/help?section=${article.section}`}
                      className="font-medium text-primary-600 hover:text-primary-800"
                    >
                      {sectionTitle}
                    </Link>
                  </div>
                </div>
                
                {article.tags && article.tags.length > 0 && (
                  <div className="mt-6">
                    <div className="flex flex-wrap gap-2">
                      {article.tags.map((tag) => (
                        <Link
                          key={tag}
                          href={`/help?tag=${tag}`}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-primary-100 text-primary-800 text-sm rounded-full hover:bg-primary-200 transition-colors"
                        >
                          <TagIcon className="size-3" />
                          {tag}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </header>
              
              <div className="prose prose-lg max-w-none prose-headings:scroll-mt-8">
                <MDXRemote
                  source={content}
                  components={{ ...mdxComponents, Screenshot, wrapper: HelpMdxWrapper }}
                  options={{
                    mdxOptions: {
                      remarkPlugins: [remarkGfm],
                      rehypePlugins: [rehypeSlug],
                    },
                  }}
                />
              </div>
              
              <div className="mt-12 pt-8 border-t border-neutral-200">
                <Link
                  href="/help"
                  className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-800 transition-colors"
                >
                  <ArrowLeftIcon className="size-4" />
                  Back to Help Center
                </Link>
              </div>
              
              <RelatedArticles article={article} />
            </article>
            
            <aside className="lg:order-last">
              <TableOfContents content={content} />
            </aside>
          </div>
        </div>
      </Container>
      

    </main>
  );
}
