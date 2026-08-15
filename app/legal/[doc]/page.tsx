import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import LegalRenderer from '@/components/legal/LegalRenderer';
import { LEGAL_DOCS, getLegalDoc } from '@/lib/legal/content';

const BASE = 'https://www.sitedz.com';

export function generateStaticParams() {
  return LEGAL_DOCS.map((d) => ({ doc: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ doc: string }>;
}): Promise<Metadata> {
  const { doc } = await params;
  const legal = getLegalDoc(doc);
  if (!legal) return {};

  // SSR renders the default site language (Arabic); the page itself follows the
  // visitor's language toggle client-side.
  const title = `${legal.title.ar} | SiteDZ`;
  return {
    title,
    description: legal.description.ar,
    alternates: { canonical: `${BASE}/legal/${legal.slug}` },
    openGraph: {
      title,
      description: legal.description.ar,
      url: `${BASE}/legal/${legal.slug}`,
      siteName: 'SiteDZ',
      type: 'website',
      locale: 'ar_DZ',
    },
  };
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ doc: string }>;
}) {
  const { doc } = await params;
  const legal = getLegalDoc(doc);
  if (!legal) notFound();

  return <LegalRenderer doc={legal} />;
}
