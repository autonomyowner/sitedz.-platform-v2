'use client'

import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import { useLanguage } from '@/lib/LanguageContext'
import { localText } from '@/lib/translations'

import { CONTACT } from '@/lib/brand'

const PHONE_1 = '0697 33 94 50'
const PHONE_1_TEL = `+${CONTACT.whatsapp}`
const PHONE_2 = '0550 17 46 40'
const PHONE_2_TEL = CONTACT.phoneSecondary
const EMAIL = CONTACT.supportEmail

export default function ContactPageClient() {
  const { language, dir } = useLanguage()

  const phones = [
    { display: PHONE_1, tel: PHONE_1_TEL, wa: PHONE_1_TEL.replace('+', '') },
    { display: PHONE_2, tel: PHONE_2_TEL, wa: PHONE_2_TEL.replace('+', '') },
  ]

  return (
    <main dir={dir}>
      <Navbar />

      {/* Hero */}
      <section className="bg-gradient-to-b from-[#0054A6] to-[#003d7a] text-white pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1
            className="text-4xl md:text-5xl font-bold mb-4"
            style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
          >
            {localText(language, {
              ar: 'اتصل بنا',
              en: 'Contact Us',
              fr: 'Contactez-nous',
            })}
          </h1>
          <p className="text-lg md:text-xl text-blue-100 max-w-2xl mx-auto">
            {localText(language, {
              ar: 'فريق SiteDZ في خدمتك. تواصل معنا عبر الهاتف، واتساب أو البريد الإلكتروني وسنرد عليك في أقرب وقت.',
              en: 'The SiteDZ team is here for you. Reach us by phone, WhatsApp or email and we will get back to you as soon as possible.',
              fr: "L'équipe SiteDZ est à votre service. Contactez-nous par téléphone, WhatsApp ou e-mail et nous vous répondrons au plus vite.",
            })}
          </p>
        </div>
      </section>

      {/* Contact cards */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <div className="grid md:grid-cols-3 gap-6">
          {/* Phone cards */}
          {phones.map((phone, i) => (
            <div
              key={phone.tel}
              className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm hover:shadow-md transition"
            >
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#0054A6]/10 flex items-center justify-center">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0054A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">
                {localText(language, {
                  ar: `الهاتف ${i + 1}`,
                  en: `Phone ${i + 1}`,
                  fr: `Téléphone ${i + 1}`,
                })}
              </h2>
              <a
                href={`tel:${phone.tel}`}
                dir="ltr"
                className="block text-xl font-semibold text-[#0054A6] hover:text-[#00AEEF] transition-colors mb-4"
              >
                {phone.display}
              </a>
              <a
                href={`https://wa.me/${phone.wa}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#22B14C] text-white font-medium hover:bg-[#1c9540] transition-colors"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
                </svg>
                WhatsApp
              </a>
            </div>
          ))}

          {/* Email card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm hover:shadow-md transition">
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#F7941D]/10 flex items-center justify-center">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#F7941D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">
              {localText(language, {
                ar: 'البريد الإلكتروني',
                en: 'Email',
                fr: 'E-mail',
              })}
            </h2>
            <a
              href={`mailto:${EMAIL}`}
              dir="ltr"
              className="block text-lg font-semibold text-[#0054A6] hover:text-[#00AEEF] transition-colors mb-4 break-all"
            >
              {EMAIL}
            </a>
            <a
              href={`mailto:${EMAIL}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F7941D] text-white font-medium hover:bg-[#e0851a] transition-colors"
            >
              {localText(language, {
                ar: 'أرسل رسالة',
                en: 'Send a message',
                fr: 'Envoyer un message',
              })}
            </a>
          </div>
        </div>

        {/* Availability note */}
        <div className="mt-10 bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center">
          <p className="text-slate-600">
            {localText(language, {
              ar: 'متوفرون من السبت إلى الخميس، من 9 صباحاً إلى 6 مساءً. خارج أوقات العمل، أرسل لنا رسالة على واتساب أو البريد الإلكتروني وسنرد عليك في أقرب وقت ممكن.',
              en: 'Available Saturday to Thursday, 9 AM to 6 PM. Outside working hours, send us a WhatsApp message or email and we will reply as soon as possible.',
              fr: 'Disponibles du samedi au jeudi, de 9h à 18h. En dehors des heures de travail, envoyez-nous un message WhatsApp ou un e-mail et nous vous répondrons dès que possible.',
            })}
          </p>
        </div>
      </section>

      <Footer />
    </main>
  )
}
