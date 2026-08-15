import type { Metadata } from "next";
import Link from "next/link";
import { LeadGenBanner } from "../_components/LeadGenBanner";
import { LabelDisclaimer } from "../_components/LabelDisclaimer";
import { FOOTER_CTA_AR, SIGNUP_CTA_URL } from "../_lib/darijaCopy";

export const metadata: Metadata = {
  title: "أسئلة عن مولّد تيكيات الشحن · FAQ · SiteDZ",
  description:
    "كاش أسئلة عن مولّد التيكيات؟ هنا الأجوبة على كلش — مع آش يخدم، شكون يقدر يستعمل، شحال من تيكي، فورمات الـ PDF، وكلش بوضوح.",
  alternates: { canonical: "https://www.sitedz.com/ticket/faq" },
};

interface Qa {
  q: string;
  a: string;
}

const QAS: Qa[] = [
  {
    q: "آش هو هاد التيكي بالضبط؟ هل ترسلو لياليدين ولا ZR ولا الشركات الخرى ويقبلوه؟",
    a: "التيكي اللي يولّدو الأداة هو تيكي تنظيمي مرجعي تاعك. يعني تطبعو، تلصقو على الكاراتين باش تعرف فاش الكوموندة، تنظم في المخزن، ولا تخدمو كمرجع كي تدخل البيانات يدويا في ابليكاسيون شركة التوصيل (ياليدين، ZR Express، Procolis، Maystro، Ecotrack). شركة التوصيل بنفسها تولّد تيكي رسمي تاعها بتراكينغ نمبر حقيقي كي تسلمها الكوموندة في الـdépot. الأداة هذي ما تربطش مباشرة مع الشركات — هي مجانية ومستقلة. لو حاب الربط الحقيقي (تيكيات رسمية اوتوماتيك)، استخدم SiteDZ المنصة المدفوعة اللي تربطك مباشرة مع كل الـ 5 شركات.",
  },
  {
    q: "هل عندي شركة توصيل لازم باش نستعمل الأداة؟",
    a: "لا أبدا. الأداة مفتوحة للجميع، ما يلزمكش حساب ياليدين ولا ZR ولا حتى SiteDZ. عمّر الفورم، حمّل الـ PDF، خلاص. مجانية ديركتومون.",
  },
  {
    q: "هل التيكي يخدم مع كل شركات التوصيل في الجزائر؟",
    a: "إيه. الفورمات A6 (100x150mm) هو الستاندارد المستعمل في الجزائر، يقبلو كل الشركات الكبار (Yalidine, ZR Express, Procolis, Maystro, Ecotrack) في الحجم تاع الكاراتين. التيكي يخدم كمرجع تنظيمي — كل شركة عندها نظام تراكينغ تاعها، الأداة ما تحاكيش شركة واحدة بالاسم.",
  },
  {
    q: "هل التراكينغ نمبر حقيقي؟",
    a: "لا. الـ reference (MA5-YYYYMMDD-XXXXXX) يتولّد محلي في المتصفح تاعك، ما يدخلش على أي قاعدة بيانات تاع شركة توصيل. هو مجرد كود فريد باش تنظم به الكوموندات تاعك داخليا. لو حبيت تراكينغ حقيقي اوتوماتيك على كل كوموند، اشترك في SiteDZ — يعمل الربط مع كل الشركات الـ 5 ويرجع التراكينغ نمبر الرسمي.",
  },
  {
    q: "شحال من تيكي نقدر نولّد في الوحدة؟",
    a: "ما عندناش حد. ولّدت 1 ولا 500 ولا 1000، PDF واحد يلمّ كلش. مع CSV تقدر تولّد كم ما تحب — تعطل شوية مع الأرقام الكبيرة باش المتصفح يخدم، بصح يخدم.",
  },
  {
    q: "أش هو فورمات الـ PDF؟",
    a: "كل تيكي صفحة وحدة في فورمات A6 (100x150mm، نفس قياس تيكيات شركات التوصيل الرسمية). جاهز للطابعات الحرارية thermal، ولا للطباعة العادية على ورق A4 (تقطع الورقة لـ 4 تيكيات A6 بعد الطباعة).",
  },
  {
    q: "هل البيانات تاعي تحفظ في سيرفر SiteDZ؟",
    a: "لا. كلش يخدم في المتصفح تاعك (client-side). ما نشوفوش البيانات، ما نخزنوهاش، ما نشاركوهاش مع حد. تطلع من الكومبيتر تاعك وتغلق الصفحة، يمحى كلش.",
  },
  {
    q: "أش الفرق بين هاد الأداة و SiteDZ المدفوع؟",
    a: "هاد الأداة: تيكي واحد ولا CSV → PDF تنظيمي. خلاص. SiteDZ المدفوع: ستور كاملة (نفس Shopify)، كوموندات اوتوماتيك، ربط مع 5 شركات توصيل (Yalidine, ZR Express, Procolis, Maystro, Ecotrack) مع توليد تيكيات رسمية حقيقية بتراكينغ حي، شات بوت AI، حسابات الفايدة في الوقت الحقيقي، صور ماركتينغ AI، صفحات لاندينغ AI. كاش حاجة تحتاجها لـ e-commerce في الجزائر.",
  },
  {
    q: "نقدر نبدّل لغة التيكي؟",
    a: "إيه. عندك 4 خيارات: فرنسي + عربي (الافتراضي)، فرنسي بركة، عربي بركة، انجليزي. زر على القائمة فوق الفورم باش تبدّل.",
  },
  {
    q: "كيفاش نعمر CSV؟",
    a: "زر على 'حمّل النموذج' في تاب CSV، يجيك ملف فيه الأعمدة الصحيحة + سطر مثال. عمّر سطر لكل تيكي، حفظه كـ CSV (Excel: Save As → CSV UTF-8)، وارفعه. كل سطر يولّد تيكي واحد.",
  },
  {
    q: "هل الباركود يتم سكان؟",
    a: "إيه. الباركود Code 128 ستاندارد، يتم سكان بأي سكانر باركود عادي. القيمة المخزنة هي رقم الـ reference (MA5-YYYYMMDD-XXXXXX). تقدر تخدمو في نظام التتبع الداخلي تاعك.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: QAS.map((qa) => ({
    "@type": "Question",
    name: qa.q,
    acceptedAnswer: { "@type": "Answer", text: qa.a },
  })),
};

export default function TicketFaqPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <LeadGenBanner />
      <div className="bg-white min-h-screen">
        <header className="max-w-3xl mx-auto px-4 pt-10 pb-6 text-center" dir="rtl">
          <nav className="text-sm text-slate-500 mb-4">
            <Link href="/ticket" className="hover:underline">مولّد التيكيات</Link>
            <span className="mx-2">/</span>
            <span className="text-slate-700">FAQ</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3" style={{ fontFamily: "var(--font-cairo)" }}>
            أسئلة وأجوبة
          </h1>
          <p className="text-slate-600">كلش لازم تعرفو على مولّد تيكيات الشحن تاع SiteDZ.</p>
        </header>

        <div className="max-w-3xl mx-auto px-4 py-6 space-y-6" dir="rtl">
          {QAS.map((qa, i) => (
            <details
              key={i}
              className="group bg-slate-50 border-2 border-slate-200 rounded-2xl p-5 open:border-[#00AEEF]"
            >
              <summary className="font-bold text-slate-900 cursor-pointer list-none flex items-center justify-between gap-3">
                <span className="flex-1">{qa.q}</span>
                <span className="text-2xl text-[#00AEEF] group-open:rotate-45 transition-transform shrink-0">+</span>
              </summary>
              <p className="mt-3 text-slate-700 leading-relaxed">{qa.a}</p>
            </details>
          ))}
        </div>

        <div className="max-w-3xl mx-auto px-4 py-10" dir="rtl">
          <div className="bg-gradient-to-br from-[#0054A6] to-[#003d7a] text-white rounded-3xl p-8 text-center">
            <p className="text-lg sm:text-xl font-bold mb-4">{FOOTER_CTA_AR}</p>
            <a
              href={SIGNUP_CTA_URL}
              className="inline-flex items-center justify-center bg-[#F7941D] hover:bg-[#D35400] text-white font-bold px-7 py-3 rounded-xl"
            >
              جرّب 14 يوم مجانا ←
            </a>
          </div>
        </div>

        <LabelDisclaimer />
      </div>
    </>
  );
}
