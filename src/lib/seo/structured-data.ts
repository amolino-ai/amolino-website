import { getSiteSeo, SITE_URL } from './metadata';

/** A schema.org JSON-LD value (https://schema.org, https://developers.google.com/search/docs/appearance/structured-data). */
export type JsonLdValue = string | number | boolean | JsonLdObject | JsonLdValue[];
export interface JsonLdObject {
  [key: string]: JsonLdValue | undefined;
}

const SCHEMA_CONTEXT = 'https://schema.org';
const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

export function absoluteUrl(pathOrUrl: string): string {
  return new URL(pathOrUrl, SITE_URL).toString();
}

/** Organization and WebSite, rendered once in the root layout. */
export function siteJsonLd(): JsonLdObject {
  const site = getSiteSeo();
  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORGANIZATION_ID,
        name: site.siteName,
        url: SITE_URL,
        logo: absoluteUrl(site.logo),
        description: site.defaultDescription,
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: site.siteName,
        url: SITE_URL,
        inLanguage: 'en',
        publisher: { '@id': ORGANIZATION_ID },
      },
    ],
  };
}

export interface ArticleJsonLdInput {
  path: string;
  headline: string;
  description: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  authorName?: string;
  type?: 'Article' | 'BlogPosting' | 'TechArticle';
}

export function articleJsonLd(input: ArticleJsonLdInput): JsonLdObject {
  const url = absoluteUrl(input.path);
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': input.type ?? 'Article',
    headline: input.headline,
    description: input.description,
    url,
    mainEntityOfPage: url,
    image: input.image ? absoluteUrl(input.image) : absoluteUrl(getSiteSeo().defaultImage.url),
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    author: input.authorName
      ? { '@type': 'Organization', name: input.authorName }
      : { '@id': ORGANIZATION_ID },
    publisher: { '@id': ORGANIZATION_ID },
  };
}

export interface BreadcrumbJsonLdItem {
  label: string;
  href?: string;
}

/** BreadcrumbList starting at Home. The last item is the current page, so it may omit its URL. */
export function breadcrumbJsonLd(items: BreadcrumbJsonLdItem[]): JsonLdObject {
  const trail: BreadcrumbJsonLdItem[] = [{ label: 'Home', href: '/' }, ...items];
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: item.href ? absoluteUrl(item.href) : undefined,
    })),
  };
}

/**
 * Props for `<script type="application/ld+json" {...toJsonLdScript(data)} />`.
 * Escapes "<" so content can never close the script tag early.
 */
export function toJsonLdScript(data: JsonLdObject): { dangerouslySetInnerHTML: { __html: string } } {
  return { dangerouslySetInnerHTML: { __html: JSON.stringify(data).replace(/</g, '\\u003c') } };
}
