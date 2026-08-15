import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { BLOG_POSTS } from '@/lib/blog/posts';

const BASE = 'https://www.sitedz.com';

export const metadata: Metadata = {
  title: 'مدونة SiteDZ | نصائح التجارة الإلكترونية في الجزائر',
  description:
    'مقالات ونصائح عملية حول التجارة الإلكترونية، البيع أونلاين، شركات التوصيل، والتسويق للبائعين في الجزائر.',
  alternates: { canonical: `${BASE}/blog` },
  openGraph: {
    title: 'مدونة SiteDZ | نصائح التجارة الإلكترونية في الجزائر',
    description:
      'مقالات ونصائح عملية حول التجارة الإلكترونية والبيع أونلاين في الجزائر.',
    url: `${BASE}/blog`,
    siteName: 'SiteDZ',
    type: 'website',
    locale: 'ar_DZ',
  },
};

export default function BlogIndex() {
  return (
    <main dir="rtl">
      <Navbar />

      <section className="max-w-4xl mx-auto px-6 pt-32 pb-16">
        <h1 className="text-4xl md:text-5xl font-bold text-[#0054A6] mb-4">مدونة SiteDZ</h1>
        <p className="text-xl text-slate-600 mb-12">
          نصائح ومقالات عملية لمساعدتك على النجاح في التجارة الإلكترونية في الجزائر.
        </p>

        <div className="space-y-6">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="block bg-white border border-slate-200 rounded-2xl p-6 hover:border-[#0054A6] hover:shadow-md transition"
            >
              <h2 className="text-2xl font-bold text-slate-900 mb-2">{post.title}</h2>
              <p className="text-slate-600 mb-3">{post.description}</p>
              <span className="text-sm text-[#F7941D] font-medium">
                اقرأ المزيد ← {post.readingMinutes} دقائق
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
