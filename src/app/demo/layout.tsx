import { getPageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';

// The demo page is a client component, so its metadata lives here.
export const metadata: Metadata = getPageMetadata('/demo');

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
