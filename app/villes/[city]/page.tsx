import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { SEO_CITIES, getCity } from '@/lib/seo/cities';

const BASE = 'https://www.sitedz.com';

export function generateStaticParams() {
  return SEO_CITIES.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  const c = getCity(city);
  if (!c) return {};

  const title = `إنشاء متجر إلكتروني في ${c.nameAr} | SiteDZ`;
  const description = `أنشئ متجرك الإلكتروني في ${c.nameAr} مع SiteDZ. منتجات غير محدودة، إشعارات فورية للطلبات، وربط مباشر مع شركات التوصيل التي تغطي ${c.nameAr} وكامل الجزائر. ابدأ مجاناً.`;

  return {
    title,
    description,
    alternates: { canonical: `${BASE}/villes/${c.slug}` },
    openGraph: {
      title,
      description,
      url: `${BASE}/villes/${c.slug}`,
      siteName: 'SiteDZ',
      type: 'website',
      locale: 'ar_DZ',
      images: [{ url: '/logo.png', alt: 'SiteDZ' }],
    },
  };
}

export default async function CityPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  const c = getCity(city);
  if (!c) notFound();

  const otherCities = SEO_CITIES.filter((x) => x.slug !== c.slug).slice(0, 8);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `إنشاء متجر إلكتروني في ${c.nameAr}`,
    serviceType: 'منصة تجارة إلكترونية',
    areaServed: { '@type': 'City', name: c.nameAr },
    provider: { '@type': 'Organization', name: 'SiteDZ', url: BASE },
    url: `${BASE}/villes/${c.slug}`,
  };

  return (
    <main dir="rtl">
      <Navbar />

      <section className="max-w-4xl mx-auto px-6 pt-32 pb-16">
        <p className="text-[#F7941D] font-semibold mb-3">التجارة الإلكترونية في {c.nameAr}</p>
        <h1 className="text-4xl md:text-5xl font-bold text-[#0054A6] leading-tight mb-6">
          أنشئ متجرك الإلكتروني في {c.nameAr} مجاناً
        </h1>
        <p className="text-xl text-slate-600 leading-relaxed mb-8">
          SiteDZ هو البديل الجزائري لشوبيفاي. إذا كنت بائعاً في {c.nameAr} وتبحث عن طريقة احترافية
          لبيع منتجاتك عبر الإنترنت، يمكنك إنشاء متجرك في دقائق — بدون خبرة تقنية، وبدون أي تكلفة للبداية.
        </p>
        <Link
          href="/signup"
          className="inline-block bg-[#F7941D] text-white font-semibold px-8 py-4 rounded-xl hover:opacity-90 transition"
        >
          أنشئ متجرك الآن
        </Link>
      </section>

      <section className="max-w-4xl mx-auto px-6 pb-16 space-y-10">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">
            لماذا SiteDZ لبائعي {c.nameAr}؟
          </h2>
          <ul className="space-y-3 text-slate-700 text-lg leading-relaxed list-disc pr-6">
            <li>متجر احترافي بقوالب جاهزة ومتجاوبة مع الهاتف، يدعم اللغة العربية والفرنسية.</li>
            <li>ربط مباشر مع شركات التوصيل (Yalidine، ZR Express، Maystro وغيرها) التي تغطي {c.nameAr}.</li>
            <li>إشعارات فورية لكل طلب جديد عبر تيليغرام والبريد الإلكتروني، حتى لا يفوتك أي طلب.</li>
            <li>الدفع عند الاستلام (COD) مفعّل افتراضياً — الطريقة الأكثر استخداماً في الجزائر.</li>
            <li>منتجات غير محدودة، مساعد ذكاء اصطناعي، وأدوات تسويق مدمجة.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">
            كيف تبدأ البيع أونلاين في {c.nameAr}؟
          </h2>
          <ol className="space-y-3 text-slate-700 text-lg leading-relaxed list-decimal pr-6">
            <li>أنشئ حسابك المجاني على SiteDZ.</li>
            <li>أضف منتجاتك وصورها، وحدّد الأسعار.</li>
            <li>اختر قالب متجرك وخصّص الألوان والشعار.</li>
            <li>اربط شركة التوصيل المفضّلة لديك واطلق متجرك.</li>
          </ol>
        </div>

        <div className="bg-slate-50 rounded-2xl p-8 text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-3">
            جاهز تطلق متجرك في {c.nameAr}؟
          </h2>
          <p className="text-slate-600 mb-6">ابدأ مجاناً اليوم — بدون بطاقة بنكية.</p>
          <Link
            href="/signup"
            className="inline-block bg-[#0054A6] text-white font-semibold px-8 py-4 rounded-xl hover:opacity-90 transition"
          >
            أنشئ متجرك مجاناً
          </Link>
        </div>

        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">مدن أخرى</h2>
          <div className="flex flex-wrap gap-2">
            {otherCities.map((oc) => (
              <Link
                key={oc.slug}
                href={`/villes/${oc.slug}`}
                className="px-4 py-2 rounded-full border border-slate-200 text-slate-600 hover:border-[#0054A6] hover:text-[#0054A6] transition text-sm"
              >
                متجر إلكتروني في {oc.nameAr}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Footer />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </main>
  );
}
