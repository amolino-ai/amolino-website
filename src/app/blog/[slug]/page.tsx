import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { Footer } from '@/components/Footer';
import { Breadcrumb } from '@/components/Breadcrumb';
import { RelatedContentSection } from '@/components/RelatedContentSection';
import * as mdxComponents from '@/components/Mdx';
import { getAllBlogPosts, getBlogPageContent, getBlogPost, getBlogPostContent, getFooterContent, getRelatedPosts } from '@/lib/content';
import { cn } from '@/lib/utils'; // or import clsx from 'clsx'
import { ChevronLeftIcon } from '@heroicons/react/16/solid';
import dayjs from 'dayjs';
import { articleJsonLd, buildMetadata, toJsonLdScript } from '@/lib/seo';
import type { Metadata } from 'next';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { notFound } from 'next/navigation';
import styles from '../blog.module.css';
import Image from 'next/image';

export const dynamic = 'force-static';
export const revalidate = 0;

export async function generateStaticParams() {
  const posts = await getAllBlogPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    return { title: 'Post Not Found' };
  }

  return buildMetadata({
    path: `/blog/${slug}`,
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.excerpt,
    type: 'article',
    publishedTime: post.publishedAt,
    authors: post.author ? [post.author.name] : undefined,
    image: post.mainImage && {
      url: post.mainImage.src,
      width: post.mainImage.width,
      height: post.mainImage.height,
      alt: post.mainImage.alt,
    },
  });
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  const content = await getBlogPostContent(slug);
  const footerContent = await getFooterContent();
  const blogPageContent = await getBlogPageContent();
  const relatedPosts = await getRelatedPosts(slug, 3);

  if (!post || !content) {
    notFound();
  }


  const breadcrumbItems = [
    { label: 'Blog', href: '/blog' },
    { label: post.title },
  ];

  const jsonLd = articleJsonLd({
    type: 'BlogPosting',
    path: `/blog/${slug}`,
    headline: post.title,
    description: post.seoDescription ?? post.excerpt,
    image: post.mainImage?.src,
    datePublished: post.publishedAt,
    authorName: post.author?.name,
  });

  return (
    <main className="overflow-hidden">
      <script type="application/ld+json" {...toJsonLdScript(jsonLd)} />
      <Container className="relative">
        <Breadcrumb items={breadcrumbItems} className="py-4" />
        <div className={cn(styles.blogContent, 'pb-24')}>
          <div className={styles.blogHeader}>
            <p className={cn(styles.blogSubheading, 'mt-16')}>{dayjs(post.publishedAt).format('dddd, MMMM D, YYYY')}</p>
            <h1 className={cn(styles.blogTitle, 'mt-2')}>{post.title}</h1>
          </div>

          <div className={styles.blogMeta}>
            {post.author && (
              <div className="flex items-center gap-3">
                {post.author.image && (
                  <Image alt={post.author.name} src={post.author.image} width={32} height={32} className="aspect-square size-8 rounded-full object-cover" loading="lazy" />
                )}
                <div className={styles.blogAuthor}>{post.author.name}</div>
              </div>
            )}

            {Array.isArray(post.categories) && post.categories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {post.categories.map((category) => (
                  <span key={category.slug} className={styles.blogCategory}>
                    {category.title}
                  </span>
                ))}
              </div>
            )}
          </div>

          {post.mainImage && (
            <Image
              alt={post.mainImage.alt}
              src={post.mainImage.src}
              width={post.mainImage.width}
              height={post.mainImage.height}
              className="mt-10  rounded-2xl object-cover shadow-xl"
            />
          )}

          <div className={styles.blogProse}>
            <MDXRemote source={content} components={mdxComponents} />
          </div>

          {relatedPosts.length > 0 && (
            <RelatedContentSection
              className="mt-16 rounded-3xl"
              eyebrow={blogPageContent.relatedPosts.eyebrow}
              title={blogPageContent.relatedPosts.title}
              description={blogPageContent.relatedPosts.description}
              ctaLabel={blogPageContent.relatedPosts.ctaLabel}
              items={relatedPosts.map((relatedPost) => ({
                href: `/blog/${relatedPost.slug}`,
                title: relatedPost.title,
                description: relatedPost.excerpt,
              }))}
            />
          )}

          <div className={styles.blogBackButton}>
            <Button variant="outline" href="/blog">
              <ChevronLeftIcon className="size-4" />
              Back to blog
            </Button>
          </div>
        </div>
      </Container>
      <Footer content={footerContent} />
    </main>
  );
}
