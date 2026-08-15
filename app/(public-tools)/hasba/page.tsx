import type { Metadata } from "next";
import { CalculatorTool } from "./_components/CalculatorTool";
import {
  HERO_BANNER_AR,
  HERO_BANNER_CTA_AR,
  PAGE_TITLE_AR,
  PAGE_SUBTITLE_EN,
  PAGE_INTRO_AR,
  FOOTER_CTA_AR,
  FOOTER_CTA_BUTTON_AR,
  DISCLAIMER_AR,
  SIGNUP_CTA_URL,
} from "./_lib/darijaCopy";

export const metadata: Metadata = {
  title: "حاسبة الربح للكوموند COD مجانا | Free COD Profit Calculator · SiteDZ",
  description:
    "حاسبة ربح مجانية لتجار الجزائر — احسب الربح الحقيقي تاع كل كوموند بعد الليفريزون، البيبليسيتي ونسبة الرتور، واعرف بقداه تبيع. مجاني، بدون حساب.",
  alternates: {
    canonical: "https://www.sitedz.com/hasba",
  },
  openGraph: {
    title: "حاسبة الربح للكوموند COD · Free COD Profit Calculator",
    description:
      "Calculate the real profit per COD order in Algeria — after delivery, ads, and return rate. Find your ideal selling price. Free, no signup.",
    url: "https://www.sitedz.com/hasba",
    siteName: "SiteDZ",
    type: "website",
    locale: "ar_DZ",
  },
  twitter: {
    card: "summary_large_image",
    title: "حاسبة الربح للكوموند COD · SiteDZ",
    description: "Real COD profit per order, after delivery, ads, and returns. Free, no signup.",
  },
};

const schemaJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SiteDZ COD Profit Calculator",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "DZD",
  },
  inLanguage: ["ar", "fr", "en"],
  description:
    "Free in-browser calculator for Algerian COD e-commerce sellers. Computes real net profit per delivered order after delivery fees, ad spend, confirmation rate, and return rate, and recommends an ideal selling price. No signup required.",
  url: "https://www.sitedz.com/hasba",
  publisher: {
    "@type": "Organization",
    name: "SiteDZ",
    url: "https://www.sitedz.com",
  },
};

export default function HasbaToolPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJsonLd) }}
      />

      {/* Lead-gen banner */}
      <div className="bg-gradient-to-r from-[#0054A6] to-[#00AEEF] text-white">
        <div
          className="max-w-5xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right"
          dir="rtl"
        >
          <p className="text-sm sm:text-base font-medium leading-snug">{HERO_BANNER_AR}</p>
          <a
            href={SIGNUP_CTA_URL}
            className="shrink-0 inline-flex items-center justify-center bg-[#F7941D] hover:bg-[#D35400] active:bg-[#B8864C] text-white font-bold px-5 py-2.5 rounded-xl transition-all whitespace-nowrap"
          >
            {HERO_BANNER_CTA_AR}
          </a>
        </div>
      </div>

      <div className="bg-slate-50 min-h-screen">
        {/* Intro */}
        <header className="max-w-5xl mx-auto px-4 pt-10 pb-6 text-center" dir="rtl">
          <h1
            className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 mb-3"
            style={{ fontFamily: "var(--font-cairo), sans-serif" }}
          >
            {PAGE_TITLE_AR}
          </h1>
          <p
            className="text-base sm:text-lg text-slate-700 mb-2"
            style={{ fontFamily: "var(--font-outfit), sans-serif" }}
            dir="ltr"
          >
            {PAGE_SUBTITLE_EN}
          </p>
          <p className="text-slate-600 max-w-2xl mx-auto leading-relaxed">{PAGE_INTRO_AR}</p>
        </header>

        {/* Tool */}
        <CalculatorTool />

        {/* Footer CTA */}
        <div className="max-w-4xl mx-auto px-4 py-10 text-center" dir="rtl">
          <div className="bg-gradient-to-br from-[#0054A6] to-[#003d7a] text-white rounded-3xl p-8 sm:p-12">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">{FOOTER_CTA_AR}</h2>
            <a
              href={SIGNUP_CTA_URL}
              className="inline-flex items-center justify-center bg-[#F7941D] hover:bg-[#D35400] text-white font-bold px-8 py-4 rounded-xl text-lg mt-3"
            >
              {FOOTER_CTA_BUTTON_AR}
            </a>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="max-w-3xl mx-auto px-4 pb-12 text-center" dir="rtl">
          <p className="text-xs text-slate-500 leading-relaxed">{DISCLAIMER_AR}</p>
        </div>
      </div>
    </>
  );
}
