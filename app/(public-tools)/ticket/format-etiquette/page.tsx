import type { Metadata } from "next";
import Link from "next/link";
import { LeadGenBanner } from "../_components/LeadGenBanner";
import { LabelDisclaimer } from "../_components/LabelDisclaimer";
import { FOOTER_CTA_AR, SIGNUP_CTA_URL } from "../_lib/darijaCopy";

export const metadata: Metadata = {
  title: "فورمات تيكي الشحن · Format ticket · SiteDZ",
  description:
    "كلش لازم تعرفو على فورمات تيكي الشحن الستاندارد في الجزائر: المقاسات (A6 100x150mm)، الباركود (Code 128)، الحقول المطلوبة. متوافق مع كل شركات التوصيل.",
  alternates: { canonical: "https://www.sitedz.com/ticket/format-etiquette" },
};

export default function FormatEtiquettePage() {
  return (
    <>
      <LeadGenBanner />
      <div className="bg-white min-h-screen">
        <header className="max-w-3xl mx-auto px-4 pt-10 pb-6 text-center" dir="rtl">
          <nav className="text-sm text-slate-500 mb-4">
            <Link href="/ticket" className="hover:underline">مولّد التيكيات</Link>
            <span className="mx-2">/</span>
            <span className="text-slate-700">فورمات التيكي</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3" style={{ fontFamily: "var(--font-cairo)" }}>
            فورمات تيكي الشحن
          </h1>
          <p className="text-slate-600">المواصفات التقنية، باش تفهم وين كلش وعلاش.</p>
        </header>

        <article className="max-w-3xl mx-auto px-4 py-6 space-y-10" dir="rtl">
          {/* Dimensions */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">📐 المقاسات</h2>
            <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-5 space-y-2 text-slate-700">
              <p><strong>القياس:</strong> A6 — <code className="font-mono bg-white px-2 py-0.5 rounded border">100mm × 150mm</code> (4 × 6 inches)</p>
              <p><strong>الاتجاه:</strong> Portrait (طولي)</p>
              <p><strong>الهامش:</strong> 5mm من كل ناحية</p>
              <p><strong>دقة الطباعة:</strong> 300 DPI ولا أكثر (للطابعات الحرارية)</p>
            </div>
            <p className="text-slate-700 mt-3 leading-relaxed">
              هاد المقاس هو الستاندارد المستعمل في الجزائر لتيكيات الشحن (Yalidine، ZR Express، Procolis، Maystro، Ecotrack). الطابعات الحرارية كلها تدعمو، والورق A4 يقطع لـ 4 تيكيات A6.
            </p>
          </section>

          {/* Barcode */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">📊 الباركود</h2>
            <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-5 space-y-2 text-slate-700">
              <p><strong>النوع:</strong> Code 128 (ستاندارد عالمي)</p>
              <p><strong>المحتوى:</strong> رقم الـ reference، شي بحال <code className="font-mono bg-white px-2 py-0.5 rounded border">MA5-20260520-A1B2C3</code></p>
              <p><strong>الحجم:</strong> 85mm × 12mm (يفركس في وسط التيكي)</p>
              <p><strong>السكان:</strong> يخدم مع أي قارئ باركود عادي (USB ولا Bluetooth)</p>
            </div>
            <p className="text-slate-700 mt-3 leading-relaxed">
              Code 128 يدعم الحروف والأرقام (alphanumeric)، عكس Code 39 ولا EAN. هو الأنسب لرموز الـ reference اللي فيها حروف + أرقام + شرطات.
            </p>
          </section>

          {/* QR */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">🔲 QR Code</h2>
            <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-5 space-y-2 text-slate-700">
              <p><strong>المحتوى:</strong> رابط <code className="font-mono bg-white px-2 py-0.5 rounded border text-xs">https://www.sitedz.com/ticket?ref=...</code></p>
              <p><strong>الحجم:</strong> 18mm × 18mm (في الناحية اليمنى فوق)</p>
              <p><strong>الاستعمال:</strong> سكان بالتيليفون → يفتح الصفحة SiteDZ (انطباع برند بسيط)</p>
            </div>
          </section>

          {/* Fields */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">📋 الحقول</h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-200 px-3 py-2 text-right">الحقل</th>
                    <th className="border border-slate-200 px-3 py-2 text-right">المحتوى</th>
                    <th className="border border-slate-200 px-3 py-2 text-right">مطلوب؟</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td className="border border-slate-200 px-3 py-2">المرسل (Expéditeur)</td><td className="border border-slate-200 px-3 py-2">اسم، هاتف، ولاية</td><td className="border border-slate-200 px-3 py-2">إيه</td></tr>
                  <tr><td className="border border-slate-200 px-3 py-2">المستلم (Destinataire)</td><td className="border border-slate-200 px-3 py-2">اسم، هاتف، عنوان، بلدية، ولاية</td><td className="border border-slate-200 px-3 py-2">إيه</td></tr>
                  <tr><td className="border border-slate-200 px-3 py-2">نوع التوصيل</td><td className="border border-slate-200 px-3 py-2">للمنزل (Domicile) ولا للمكتب (Stop-desk)</td><td className="border border-slate-200 px-3 py-2">إيه</td></tr>
                  <tr><td className="border border-slate-200 px-3 py-2">المنتج (Produit)</td><td className="border border-slate-200 px-3 py-2">اسم/وصف المنتج</td><td className="border border-slate-200 px-3 py-2">إيه</td></tr>
                  <tr><td className="border border-slate-200 px-3 py-2">COD</td><td className="border border-slate-200 px-3 py-2">المبلغ بالدزد (DZD)</td><td className="border border-slate-200 px-3 py-2">إيه</td></tr>
                  <tr><td className="border border-slate-200 px-3 py-2">الوزن (Poids)</td><td className="border border-slate-200 px-3 py-2">بالكيلوغرام، الافتراضي 1 kg</td><td className="border border-slate-200 px-3 py-2">لا</td></tr>
                  <tr><td className="border border-slate-200 px-3 py-2">Reference</td><td className="border border-slate-200 px-3 py-2">يتولّد اوتوماتيك ولا تكتبو</td><td className="border border-slate-200 px-3 py-2">لا</td></tr>
                  <tr><td className="border border-slate-200 px-3 py-2">ملاحظات</td><td className="border border-slate-200 px-3 py-2">نص حر</td><td className="border border-slate-200 px-3 py-2">لا</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Why */}
          <section className="bg-blue-50 border-2 border-[#00AEEF] rounded-2xl p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-3">علاش هاد الفورمات بالضبط؟</h2>
            <p className="text-slate-700 leading-relaxed">
              عملنا الفورمات هذا باش يكون <strong>متوافق بصريا</strong> مع تيكيات شركات التوصيل الرسمية في الجزائر (Yalidine, ZR Express, Procolis, Maystro, Ecotrack) — نفس المقاس، نفس التنظيم، نفس البيانات. هكذا تخدمو كمرجع داخلي والكوموندة تظل منسقة من المخزن حتى للموزّع. بصح <strong>هاد التيكيات مرجعية، مش رسمية</strong> — شركة التوصيل تولّد تيكي رسمي تاعها بتراكينغ حقيقي (شوف <Link href="/ticket/faq" className="text-[#0054A6] underline">FAQ</Link> للتفاصيل).
            </p>
          </section>

          {/* Internal links */}
          <section className="border-t border-slate-200 pt-6">
            <h3 className="text-lg font-bold text-slate-900 mb-3">روابط مفيدة:</h3>
            <ul className="space-y-2 text-[#0054A6]">
              <li><Link href="/ticket" className="hover:underline">→ المولّد</Link></li>
              <li><Link href="/ticket/comment-utiliser" className="hover:underline">→ كيفاش تستعمل</Link></li>
              <li><Link href="/ticket/faq" className="hover:underline">→ FAQ</Link></li>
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
