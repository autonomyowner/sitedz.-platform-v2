import type { Metadata } from "next";
import Link from "next/link";
import { LeadGenBanner } from "./_components/LeadGenBanner";
import { LabelToolTabs } from "./_components/LabelToolTabs";
import { LabelDisclaimer } from "./_components/LabelDisclaimer";
import { FOOTER_CTA_AR, SIGNUP_CTA_URL } from "./_lib/darijaCopy";

export const metadata: Metadata = {
  title: "مولّد تيكيات الشحن مجاني | Free Shipping Ticket Generator · SiteDZ",
  description:
    "مولّد تيكيات شحن مجاني لكل شركات التوصيل في الجزائر — ياليدين، ZR Express، Procolis، Maystro، Ecotrack. عمّر الفورم أو ارفع CSV واحصل على PDF جاهز للطباعة. مجاني، بدون حساب.",
  alternates: {
    canonical: "https://www.sitedz.com/ticket",
  },
  openGraph: {
    title: "مولّد تيكيات شحن مجاني · Free Shipping Ticket Generator",
    description:
      "Generate shipping tickets compatible with Yalidine, ZR Express, Procolis, Maystro, Ecotrack. Single form or bulk CSV. No signup, no API key.",
    url: "https://www.sitedz.com/ticket",
    siteName: "SiteDZ",
    type: "website",
    locale: "ar_DZ",
  },
  twitter: {
    card: "summary_large_image",
    title: "مولّد تيكيات شحن مجاني · SiteDZ",
    description: "Generate shipping tickets for all major Algerian delivery providers. Free, no signup.",
  },
};

const schemaJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SiteDZ Shipping Ticket Generator",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "DZD",
  },
  inLanguage: ["ar", "fr", "en"],
  description:
    "Free in-browser tool for generating shipping tickets (A6, 100x150mm) compatible with all major Algerian delivery providers (Yalidine, ZR Express, Procolis, Maystro, Ecotrack). Single form or CSV upload. No signup required.",
  url: "https://www.sitedz.com/ticket",
  publisher: {
    "@type": "Organization",
    name: "SiteDZ",
    url: "https://www.sitedz.com",
  },
};

export default function TicketToolPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJsonLd) }}
      />
      <LeadGenBanner />
      <div className="bg-slate-50 min-h-screen">
        {/* Page intro */}
        <header className="max-w-5xl mx-auto px-4 pt-10 pb-6 text-center" dir="rtl">
          <h1
            className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 mb-3"
            style={{ fontFamily: "var(--font-cairo), sans-serif" }}
          >
            مولّد تيكيات الشحن مجاني
          </h1>
          <p
            className="text-base sm:text-lg text-slate-700 mb-2"
            style={{ fontFamily: "var(--font-outfit), sans-serif" }}
            dir="ltr"
          >
            Free shipping ticket generator · Yalidine, ZR Express, Procolis, Maystro, Ecotrack
          </p>
          <p className="text-slate-600 max-w-2xl mx-auto leading-relaxed">
            عمّر الفورم أو ارفع CSV، تحصل على PDF جاهز للطباعة في ثواني. متوافق مع كل شركات التوصيل في الجزائر. 100% مجاني، بدون حساب، بدون API.
          </p>
          <nav className="mt-5 flex flex-wrap gap-3 justify-center text-sm">
            <Link href="/ticket/comment-utiliser" className="text-[#0054A6] hover:underline">كيفاش تستعمل</Link>
            <span className="text-slate-300">·</span>
            <Link href="/ticket/format-etiquette" className="text-[#0054A6] hover:underline">فورمات التيكي</Link>
            <span className="text-slate-300">·</span>
            <Link href="/ticket/faq" className="text-[#0054A6] hover:underline">FAQ</Link>
          </nav>
        </header>

        {/* Tool */}
        <LabelToolTabs />

        {/* Footer CTA */}
        <div className="max-w-4xl mx-auto px-4 py-10 text-center" dir="rtl">
          <div className="bg-gradient-to-br from-[#0054A6] to-[#003d7a] text-white rounded-3xl p-8 sm:p-12">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">{FOOTER_CTA_AR}</h2>
            <a
              href={SIGNUP_CTA_URL}
              className="inline-flex items-center justify-center bg-[#F7941D] hover:bg-[#D35400] text-white font-bold px-8 py-4 rounded-xl text-lg mt-3"
            >
              ابدأ التجربة المجانية ←
            </a>
          </div>
        </div>

        <LabelDisclaimer />
      </div>
    </>
  );
}
