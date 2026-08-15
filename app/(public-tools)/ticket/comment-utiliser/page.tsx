import type { Metadata } from "next";
import Link from "next/link";
import { LeadGenBanner } from "../_components/LeadGenBanner";
import { LabelDisclaimer } from "../_components/LabelDisclaimer";
import { FOOTER_CTA_AR, SIGNUP_CTA_URL } from "../_lib/darijaCopy";

export const metadata: Metadata = {
  title: "كيفاش تستعمل مولّد تيكيات الشحن · Comment utiliser · SiteDZ",
  description:
    "دليل كامل خطوة بخطوة باش تستعمل مولّد تيكيات الشحن تاع SiteDZ. تيكي واحد ولا CSV متعدد، بدون اطالة. متوافق مع كل شركات التوصيل.",
  alternates: { canonical: "https://www.sitedz.com/ticket/comment-utiliser" },
};

export default function CommentUtiliserPage() {
  return (
    <>
      <LeadGenBanner />
      <div className="bg-white min-h-screen">
        <header className="max-w-3xl mx-auto px-4 pt-10 pb-6 text-center" dir="rtl">
          <nav className="text-sm text-slate-500 mb-4">
            <Link href="/ticket" className="hover:underline">مولّد التيكيات</Link>
            <span className="mx-2">/</span>
            <span className="text-slate-700">كيفاش تستعمل</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3" style={{ fontFamily: "var(--font-cairo)" }}>
            كيفاش تستعمل مولّد التيكيات
          </h1>
          <p className="text-slate-600">دليل ديركتومون، خطوة بخطوة. بدون اطالة.</p>
        </header>

        <article className="max-w-3xl mx-auto px-4 py-6 space-y-10" dir="rtl">
          {/* Step 1 */}
          <section>
            <div className="flex items-start gap-4 mb-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#0054A6] text-white text-lg font-bold shrink-0">1</span>
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">اختر التاب: تيكي واحد ولا CSV</h2>
                <p className="text-slate-700 leading-relaxed">
                  لو عندك تيكي واحد، اختر <strong>"تيكي واحد"</strong>. لو عندك 10 ولا 100 ولا 1000 كوموند، اختر <strong>"CSV"</strong> باش تولّدهم كلش في PDF واحد.
                </p>
              </div>
            </div>
          </section>

          {/* Step 2 */}
          <section>
            <div className="flex items-start gap-4 mb-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#0054A6] text-white text-lg font-bold shrink-0">2</span>
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">عمّر بياناتك</h2>
                <p className="text-slate-700 leading-relaxed mb-3">
                  المعلومات المطلوبة:
                </p>
                <ul className="space-y-2 text-slate-700 list-disc pr-5">
                  <li><strong>المرسل:</strong> اسمك، رقم تيليفونك، ولايتك (الافتراضي: الجزائر العاصمة).</li>
                  <li><strong>المستلم:</strong> اسم الزبون، رقمو، العنوان، البلدية، الولاية.</li>
                  <li><strong>نوع التوصيل:</strong> للمنزل (Domicile) ولا للمكتب (Stop-desk).</li>
                  <li><strong>الطلبية:</strong> اسم المنتج، مبلغ الـ COD، الوزن (الافتراضي 1 kg).</li>
                </ul>
                <p className="text-slate-700 leading-relaxed mt-3">
                  ملاحظة: رقم الـ reference يتولّد اوتوماتيك (شي بحال <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">MA5-20260520-A1B2C3</code>). لو حبيت رقم خاص تاعك، تقدر تبدلو.
                </p>
              </div>
            </div>
          </section>

          {/* Step 3 */}
          <section>
            <div className="flex items-start gap-4 mb-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#0054A6] text-white text-lg font-bold shrink-0">3</span>
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">شوف المعاينة (Preview)</h2>
                <p className="text-slate-700 leading-relaxed">
                  كي تعمر، التيكي يظهر مباشرة في الناحية. هكذا تعرف كيفاش يطلع قبل ما تحملو. تشوف الباركود، الـ QR code، كلش.
                </p>
              </div>
            </div>
          </section>

          {/* Step 4 */}
          <section>
            <div className="flex items-start gap-4 mb-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#0054A6] text-white text-lg font-bold shrink-0">4</span>
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">حمّل الـ PDF</h2>
                <p className="text-slate-700 leading-relaxed">
                  زر على <strong>"حمّل PDF"</strong>. الملف يحمّل ديركت في الكومبيتر تاعك. حجم الصفحة A6 (100x150mm، نفس قياس تيكيات شركات التوصيل). جاهز للطباعة على طابعة حرارية ولا على ورق عادي (A4 تقدر تقطعه بعد).
                </p>
              </div>
            </div>
          </section>

          {/* Step 5 (bulk) */}
          <section className="bg-blue-50 border-2 border-[#00AEEF] rounded-2xl p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-3">⚡ تاب CSV — للولّاد اللي يديرو 10+ كوموندات في النهار</h2>
            <ol className="space-y-2 text-slate-700 list-decimal pr-5">
              <li>زر على <strong>"حمّل النموذج"</strong> — يجيك ملف CSV فيه كل الأعمدة.</li>
              <li>افتحو في Excel ولا Google Sheets. عمّر سطر لكل كوموند.</li>
              <li>احفظه كـ CSV (Excel: Save As → "CSV UTF-8"). مهم يكون UTF-8 باش العربية تظهر صحيحة.</li>
              <li>ارجع للأداة، اسحب الملف على المنطقة الزرقاء (ولا زر باش تختاره).</li>
              <li>تشوف القائمة تاع الكوموندات، الأخطاء (لو كاينة)، وزر على "حمّل PDF" — يجيك ملف فيه كل التيكيات.</li>
            </ol>
          </section>

          {/* Tips */}
          <section className="border-t border-slate-200 pt-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">💡 نصائح تعجبك</h2>
            <ul className="space-y-3 text-slate-700">
              <li><strong>الطباعة:</strong> الأحسن طابعة حرارية (thermal) قياس 100x150mm، نفس اللي يستعملو موزّعي شركات التوصيل. بصح ورق A4 ديما يخدم.</li>
              <li><strong>الباركود:</strong> الـ Code 128 ستاندارد، يتم سكان بأي قارئ. تقدر تخدمو في تتبع داخلي تاعك.</li>
              <li><strong>اللغة:</strong> الافتراضي فرنسي + عربي. لو حبيت عربي فقط ولا فرنسي فقط، بدّل من القائمة فوق.</li>
              <li><strong>الخصوصية:</strong> كلش يخدم في المتصفح تاعك. بياناتك ما توصلش لسيرفر SiteDZ.</li>
            </ul>
          </section>

          {/* Internal links */}
          <section className="border-t border-slate-200 pt-6">
            <h3 className="text-lg font-bold text-slate-900 mb-3">روابط مفيدة:</h3>
            <ul className="space-y-2 text-[#0054A6]">
              <li><Link href="/ticket" className="hover:underline">→ ابدأ تستعمل المولّد</Link></li>
              <li><Link href="/ticket/format-etiquette" className="hover:underline">→ تفاصيل فورمات التيكي</Link></li>
              <li><Link href="/ticket/faq" className="hover:underline">→ أسئلة وأجوبة</Link></li>
            </ul>
          </section>
        </article>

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
