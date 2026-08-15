import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { BLOG_POSTS, getPost } from '@/lib/blog/posts';

const BASE = 'https://www.sitedz.com';

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};

  return {
    title: `${post.title} | SiteDZ`,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: `${BASE}/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.description,
      url: `${BASE}/blog/${post.slug}`,
      siteName: 'SiteDZ',
      type: 'article',
      locale: 'ar_DZ',
      images: [{ url: '/logo.png', alt: 'SiteDZ' }],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.datePublished,
    inLanguage: 'ar',
    author: { '@type': 'Organization', name: 'SiteDZ' },
    publisher: {
      '@type': 'Organization',
      name: 'SiteDZ',
      logo: { '@type': 'ImageObject', url: `${BASE}/logo.png` },
    },
    mainEntityOfPage: `${BASE}/blog/${post.slug}`,
  };

  return (
    <main dir="rtl">
      <Navbar />

      <article className="max-w-3xl mx-auto px-6 pt-32 pb-16">
        <Link href="/blog" className="text-sm text-[#0054A6] hover:underline">
          ← العودة إلى المدونة
        </Link>
        <h1 className="text-3xl md:text-4xl font-bold text-[#0054A6] leading-tight mt-4 mb-4">
          {post.title}
        </h1>
        <p className="text-slate-500 text-sm mb-8">{post.readingMinutes} دقائق قراءة</p>

        <div className="space-y-8">
          {post.sections.map((section, i) => (
            <section key={i}>
              {section.heading && (
                <h2 className="text-2xl font-bold text-slate-900 mb-3">{section.heading}</h2>
              )}
              {section.paragraphs?.map((p, j) => (
                <p key={j} className="text-lg text-slate-700 leading-relaxed mb-3">
                  {p}
                </p>
              ))}
              {section.list && (
                <ul className="space-y-2 text-lg text-slate-700 leading-relaxed list-disc pr-6">
                  {section.list.map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div className="bg-slate-50 rounded-2xl p-8 text-center mt-12">
          <h2 className="text-2xl font-bold text-slate-900 mb-3">جاهز تطلق متجرك؟</h2>
          <p className="text-slate-600 mb-6">أنشئ متجرك الإلكتروني على SiteDZ مجاناً اليوم.</p>
          <Link
            href="/signup"
            className="inline-block bg-[#F7941D] text-white font-semibold px-8 py-4 rounded-xl hover:opacity-90 transition"
          >
            أنشئ متجرك مجاناً
          </Link>
        </div>
      </article>

      <Footer />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </main>
  );
}
