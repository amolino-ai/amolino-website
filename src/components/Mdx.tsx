import clsx from 'clsx';
import NextLink from 'next/link';
import Image from 'next/image';
import { Button } from './Button';
import { Code as code, CodeGroup, Pre as pre } from './Code';
import { DocsHeading } from './headings/DocsHeading';
import { Prose } from './Prose';
import { LinkedInLink } from './LinkedInLink';
import { Screenshot } from './Screenshot';
import { GuidanceCard, GuidanceCardPair } from './GuidanceCard';
import { DemoValue } from './product/DemoValue';
import { InteractiveWidget } from './product/InteractiveWidget';
import { PartLetter } from './product/shared/PartLetter';
import { Annotation } from './annotation/Annotation';
import { CRMList } from './CRMList';

export { LinkedInLink, Screenshot, GuidanceCard, GuidanceCardPair, InteractiveWidget, DemoValue, Annotation, CRMList, PartLetter };

// Re-exports
export { Button, code, CodeGroup, pre };

// Styled internal link component available directly in MDX
export const Link = ({
  href,
  children,
  ...props
}: React.ComponentProps<typeof NextLink>) => (
  <NextLink
    href={href}
    className="text-primary-600 underline hover:text-primary-800 transition-colors"
    {...props}
  >
    {children}
  </NextLink>
);

// Link component with styling and external link handling
export const a = ({
  href,
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
  const isExternal = href?.startsWith('http') || href?.startsWith('mailto:');

  if (isExternal) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary-600 underline hover:text-primary-800 transition-colors"
        {...props}
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      href={href || '#'}
      {...props}
    >
      {children}
    </Link>
  );
};

// Wrapper
export function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <article className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-20 lg:px-8">
      {children}
      <footer className="mt-16 border-t border-neutral-200 pt-8">{/* <Feedback /> */}</footer>
    </article>
  );
}

// Heading (h1)
export const h1 = ({ id, children, ...props }: { id: string; children: React.ReactNode }) => (
  <h1
    id={id}
    {...props}
    className="font-display mt-12 mb-6 scroll-mt-24 text-4xl font-extrabold tracking-tight text-neutral-800"
  >
    {children}
    {/* <Link href={`#${id}`} className="group inline-flex items-center no-underline">
      <span className="opacity-0 group-hover:opacity-100 transition-all duration-200 text-primary-500 mr-2">
        #
      </span>
      {children}
    </Link> */}
  </h1>
);

// Heading (h2)
export const h2 = (props: React.ComponentPropsWithoutRef<typeof DocsHeading>) => (
  <div>
    <DocsHeading level={2} className="mt-10 mb-4 text-3xl" {...props} />
  </div>
);

// Heading (h3)
export const h3 = (props: React.ComponentPropsWithoutRef<typeof DocsHeading>) => (
  <DocsHeading level={3} className="mt-4 mb-4 text-2xl" {...props} />
);

// InfoIcon
const InfoIcon = ({ className, ...props }: React.ComponentPropsWithoutRef<'svg'>) => (
  <svg
    viewBox="0 0 16 16"
    aria-hidden="true"
    className={clsx('h-5 w-5 text-primary-500', className)}
    fill="currentColor"
    {...props}
  >
    <circle cx="8" cy="8" r="8" opacity="0.15" />
    <path
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      d="M6.75 7.75h1.5v3.5"
    />
    <circle cx="8" cy="4" r=".5" fill="currentColor" />
  </svg>
);

export const strong = (props: React.HTMLAttributes<HTMLSpanElement>) => (
  <span className="font-bold " {...props} />
);

export const em = (props: React.HTMLAttributes<HTMLSpanElement>) => (
  <span className="italic" {...props} />
);

// Note
export const Note = ({ children }: { children: React.ReactNode }) => (
  <div className="my-8 flex items-start gap-4 rounded-lg border-l-4 border-primary-400 bg-primary-50 p-5 shadow-sm transition-shadow duration-300 hover:shadow-md">
    <InfoIcon className="mt-0.5 flex-none" />
    <div className="prose-sm prose-blue [&>:first-child]:mt-0 [&>:last-child]:mb-0">{children}</div>
  </div>
);

// Row & Col
export const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="my-12 grid items-start gap-10 md:grid-cols-2">{children}</div>
);

export const Col = ({ children, sticky = false }: { children: React.ReactNode; sticky?: boolean }) => (
  <div
    className={clsx('space-y-8', {
      'md:sticky md:top-24': sticky,
    })}
  >
    {children}
  </div>
);

// Properties & Property
export const Properties = ({ children }: { children: React.ReactNode }) => (
  <div className="my-10 rounded-xl bg-neutral-50 p-6 shadow-lg shadow-neutral-200/50">
    <ul className="divide-y divide-neutral-200">{children}</ul>
  </div>
);

export const Property = ({ name, type, children }: { name: string; type?: string; children: React.ReactNode }) => (
  <li className="rounded-lg px-2 py-4 transition-colors duration-200 hover:bg-neutral-100">
    <dl className="grid grid-cols-1 items-center gap-y-2 sm:grid-cols-3 sm:gap-x-4">
      <dt className="text-sm font-medium text-neutral-900 sm:col-span-1">
        <code className="rounded-md bg-neutral-200 px-2 py-1 font-mono text-neutral-800">
          {name}
        </code>
      </dt>
      {type && <dd className="font-mono text-xs text-neutral-500 sm:col-span-1">{type}</dd>}
      <dd className="text-sm text-neutral-600 sm:col-span-3">{children}</dd>
    </dl>
  </li>
);

// Basic text elements
export const p = (props: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className="my-6 leading-7 text-neutral-600" {...props} />
);

export const blockquote = (props: React.HTMLAttributes<HTMLQuoteElement>) => (
  <blockquote className="my-6 border-l-4 border-neutral-200 pl-4 italic text-neutral-700" {...props} />
);

export const hr = (props: React.HTMLAttributes<HTMLHRElement>) => (
  <hr className="my-8 border-t border-neutral-200" {...props} />
);

export const del = (props: React.HTMLAttributes<HTMLModElement>) => (
  <del className="text-neutral-500 line-through" {...props} />
);

// List elements
export const ul = (props: React.HTMLAttributes<HTMLUListElement>) => (
  <ul className="my-6 list-disc pl-8 text-neutral-600" {...props} />
);

export const ol = (props: React.HTMLAttributes<HTMLOListElement>) => (
  <ol className="my-6 list-decimal pl-8 text-neutral-600" {...props} />
);

export const li = (props: React.HTMLAttributes<HTMLLIElement>) => (
  <li className="my-2" {...props} />
);

// Additional heading levels
export const h4 = (props: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h4 className="mt-8 mb-4 text-xl font-semibold text-neutral-900" {...props} />
);

export const h5 = (props: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h5 className="mt-8 mb-4 text-lg font-semibold text-neutral-900" {...props} />
);

export const h6 = (props: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h6 className="mt-8 mb-4 text-base font-semibold text-neutral-900" {...props} />
);

// Image element
export const img = ({
  src,
  alt,
  width,
  height,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement> & {
  width?: number | string;
  height?: number | string;
}) => {
  // Convert string dimensions to numbers
  const w = typeof width === 'string' ? parseInt(width, 10) : width;
  const h = typeof height === 'string' ? parseInt(height, 10) : height;

  if (!src) return null;

  // Use Image component if dimensions are available
  if (w && h && !isNaN(w) && !isNaN(h)) {
    return (
      <Image
        src={src}
        alt={alt || ''}
        width={w}
        height={h}
        className="my-8 rounded-lg shadow-lg"
        loading="lazy"
      />
    );
  }

  // Fallback to img tag for edge cases
  return (
    <img
      src={src}
      alt={alt}
      className="my-8 rounded-lg shadow-lg"
      loading="lazy"
      {...props}
    />
  );
};

// Table elements
export const table = (props: React.TableHTMLAttributes<HTMLTableElement>) => (
  <div className="my-8 overflow-x-auto">
    <table className="min-w-full divide-y divide-neutral-200 table-auto" {...props} />
  </div>
);

export const thead = (props: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className="bg-neutral-50" {...props} />
);

export const tbody = (props: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody className="divide-y divide-neutral-200 bg-white" {...props} />
);

export const tr = (props: React.HTMLAttributes<HTMLTableRowElement>) => (
  <tr className="transition hover:bg-neutral-50" {...props} />
);

export const th = (props: React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th
    className="px-3 py-1.5 text-left text-xs font-medium tracking-[0.18px] text-neutral-600"
    {...props}
  />
);

export const td = (props: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td
    className="px-3 py-4 text-sm font-medium text-neutral-900"
    {...props}
  />
);
