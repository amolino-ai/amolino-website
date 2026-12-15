import { Breadcrumb } from '@/components/Breadcrumb';
import { Container } from '@/components/Container';
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from '@vercel/analytics/next';
import { getPageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';

// The qualification index page is a client component, so its metadata lives here.
// Each framework page under this layout sets its own full metadata.
export const metadata: Metadata = getPageMetadata('/resources/frameworks/qualification');

export default function QualificationFrameworksLayout({ children }: { children: React.ReactNode }) {
  const breadcrumbItems = [
    { label: 'Resources', href: '/resources' },
    { label: 'Frameworks', href: '/resources/frameworks' },
    { label: 'Qualification', href: '/resources/frameworks/qualification' },
  ];

  return (
    <>
      <main className="flex-auto">
        <Container>
          <Breadcrumb items={breadcrumbItems} className="py-4" />
        </Container>
        {children}
        <SpeedInsights />
        <Analytics />
      </main>
    </>
  );
}