'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';
import { getPixelIds } from '@/lib/meta-pixel';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

/**
 * Storefront tracking & analytics settings — Meta Pixel + Google Analytics/SEO.
 * Self-contained (queries its own storefront + owns the save mutations) so it can
 * live on the dashboard Settings page. Renders nothing until a storefront exists.
 */
export default function StorefrontTrackingSection() {
  const { language } = useLanguage();
  const isRTL = language === 'ar';
  const storefront = useQuery(api.storefronts.getMyStorefront);
  const updateStorefront = useMutation(api.storefronts.updateStorefront);

  const [metaPixelIds, setMetaPixelIds] = useState<string[]>(['']);
  const [googleAnalyticsId, setGoogleAnalyticsId] = useState('');
  const [googleSiteVerification, setGoogleSiteVerification] = useState('');
  const [savingPixel, setSavingPixel] = useState(false);
  const [savingGoogle, setSavingGoogle] = useState(false);

  // Initialize form when storefront loads
  useEffect(() => {
    if (storefront) {
      const existingPixels = getPixelIds(storefront);
      setMetaPixelIds(existingPixels.length > 0 ? existingPixels : ['']);
      setGoogleAnalyticsId(storefront.googleAnalyticsId || '');
      setGoogleSiteVerification(storefront.googleSiteVerification || '');
    }
  }, [storefront]);

  const handleSavePixel = async () => {
    if (!storefront) return;

    // Clean: trim, drop empties, dedupe
    const cleaned = [...new Set(metaPixelIds.map((id) => id.trim()).filter(Boolean))];

    // Meta Pixel IDs are numeric (typically 15-16 digits) — catch typos before
    // they silently break tracking on the live store.
    const invalidPixel = cleaned.find((id) => !/^\d{5,20}$/.test(id));
    if (invalidPixel) {
      alert(localText(language, {
        ar: `معرّف البكسل غير صالح: ${invalidPixel} — يجب أن يكون أرقاماً فقط`,
        en: `Invalid pixel ID: ${invalidPixel} — it must contain digits only`,
        fr: `ID de pixel invalide : ${invalidPixel} — il doit contenir uniquement des chiffres`,
      }));
      return;
    }

    setSavingPixel(true);
    try {
      await updateStorefront({
        metaPixelIds: cleaned,
        // Migrate off the legacy single field — everything lives in the array now
        metaPixelId: undefined,
      });
      setMetaPixelIds(cleaned.length > 0 ? cleaned : ['']);
    } catch (error) {
      console.error('Save pixel error:', error);
      alert(localText(language, { ar: 'فشل حفظ البكسل', en: 'Failed to save pixel', fr: 'Échec de l\'enregistrement du pixel' }));
    } finally {
      setSavingPixel(false);
    }
  };

  const handleSaveGoogle = async () => {
    if (!storefront) return;

    // GA4 measurement IDs look like "G-XXXXXXXXXX" — catch typos (e.g. old
    // "UA-" IDs or stray text) before they silently break tracking.
    const gaId = googleAnalyticsId.trim().toUpperCase();
    if (gaId && !/^G-[A-Z0-9]{4,}$/.test(gaId)) {
      alert(localText(language, {
        ar: 'معرّف Google Analytics غير صالح — يجب أن يكون بصيغة G-XXXXXXXXXX',
        en: 'Invalid Google Analytics ID — it must look like G-XXXXXXXXXX',
        fr: 'ID Google Analytics invalide — il doit ressembler à G-XXXXXXXXXX',
      }));
      return;
    }
    // Verification: accept either the raw token or a full <meta ... content="TOKEN"> tag.
    let verification = googleSiteVerification.trim();
    const tagMatch = verification.match(/content=["']([^"']+)["']/i);
    if (tagMatch) verification = tagMatch[1].trim();

    setSavingGoogle(true);
    try {
      await updateStorefront({
        googleAnalyticsId: gaId || undefined,
        googleSiteVerification: verification || undefined,
      });
      setGoogleAnalyticsId(gaId);
      setGoogleSiteVerification(verification);
    } catch (error) {
      console.error('Save Google settings error:', error);
      alert(localText(language, { ar: 'فشل الحفظ', en: 'Failed to save', fr: 'Échec de l\'enregistrement' }));
    } finally {
      setSavingGoogle(false);
    }
  };

  // No storefront yet (still loading or seller hasn't created one) — render nothing
  if (!storefront) return null;

  return (
    <Card className="p-4 lg:p-6">
      <h2 className="text-base lg:text-lg font-bold text-[#0054A6] mb-4 lg:mb-6" style={{ fontFamily: 'var(--font-outfit)' }}>
        {localText(language, { ar: 'التتبّع والتحليلات', en: 'Tracking & Analytics', fr: 'Suivi et Analytics' })}
      </h2>

      {/* Meta Pixel Section */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Meta Pixel ID
          </label>
          <p className="text-xs text-slate-500 mb-2">
            {localText(language, { ar: 'أضف معرف بكسل واحد أو أكثر لتتبع التحويلات', en: 'Add one or more Pixel IDs to track conversions', fr: 'Ajoutez un ou plusieurs Pixel IDs pour le suivi des conversions' })}
          </p>
          <div className="space-y-2">
            {metaPixelIds.map((pixel, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  value={pixel}
                  onChange={(e) => {
                    const next = [...metaPixelIds];
                    next[index] = e.target.value;
                    setMetaPixelIds(next);
                  }}
                  placeholder="123456789012345"
                  className="flex-1"
                />
                {metaPixelIds.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setMetaPixelIds(metaPixelIds.filter((_, i) => i !== index))}
                    className="shrink-0 w-9 h-9 rounded-lg border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-300 flex items-center justify-center transition-colors"
                    aria-label={localText(language, { ar: 'حذف البكسل', en: 'Remove pixel', fr: 'Supprimer le pixel' })}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 mt-3">
            <button
              type="button"
              onClick={() => setMetaPixelIds([...metaPixelIds, ''])}
              className="text-sm font-medium text-[#0054A6] hover:underline w-full sm:w-auto text-start"
            >
              + {localText(language, { ar: 'أضف بكسل آخر', en: 'Add another pixel', fr: 'Ajouter un autre pixel' })}
            </button>
            <div className="sm:ms-auto">
              <Button onClick={handleSavePixel} disabled={savingPixel} variant="secondary" className="w-full sm:w-auto">
                {savingPixel ? localText(language, { ar: 'جاري...', en: 'Saving...', fr: 'Enregistrement...' }) : localText(language, { ar: 'حفظ', en: 'Save', fr: 'Enregistrer' })}
              </Button>
            </div>
          </div>
          {getPixelIds(storefront).length > 0 && (
            <p className="text-xs text-green-600 mt-2">
              {getPixelIds(storefront).length === 1
                ? localText(language, { ar: 'البكسل مفعّل', en: 'Pixel active', fr: 'Pixel actif' })
                : localText(language, { ar: `${getPixelIds(storefront).length} بكسلات مفعّلة`, en: `${getPixelIds(storefront).length} pixels active`, fr: `${getPixelIds(storefront).length} pixels actifs` })}
            </p>
          )}
        </div>

        {/* Help text - collapsible on mobile */}
        <details className="bg-slate-50 rounded-xl">
          <summary className="p-3 sm:p-4 text-sm font-medium text-slate-600 cursor-pointer">
            {localText(language, { ar: 'كيفية الحصول على Pixel ID', en: 'How to get your Pixel ID', fr: 'Comment obtenir votre Pixel ID' })}
          </summary>
          <div className="px-3 sm:px-4 pb-3 sm:pb-4 text-xs sm:text-sm text-slate-600">
            <ol className={`list-decimal ${isRTL ? 'mr-4' : 'ml-4'} space-y-1`}>
              <li>{localText(language, { ar: 'اذهب إلى Meta Events Manager', en: 'Go to Meta Events Manager', fr: 'Allez sur Meta Events Manager' })}</li>
              <li>{localText(language, { ar: 'انقر على "Connect Data Sources"', en: 'Click "Connect Data Sources"', fr: 'Cliquez sur "Connect Data Sources"' })}</li>
              <li>{localText(language, { ar: 'اختر "Web" ثم "Meta Pixel"', en: 'Select "Web" → "Meta Pixel"', fr: 'Sélectionnez "Web" puis "Meta Pixel"' })}</li>
              <li>{localText(language, { ar: 'انسخ Pixel ID', en: 'Copy the Pixel ID', fr: 'Copiez le Pixel ID' })}</li>
            </ol>
          </div>
        </details>

        {/* Google Analytics & SEO Section */}
        <div className="pt-4 mt-2 border-t border-slate-100 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {localText(language, { ar: 'Google Analytics و SEO', en: 'Google Analytics & SEO', fr: 'Google Analytics et SEO' })}
            </label>
            <p className="text-xs text-slate-500 mb-3">
              {localText(language, { ar: 'تتبّع زوار متجرك مع Google Analytics وأثبت ملكية متجرك في Google Search Console', en: 'Track your store visitors with Google Analytics and verify ownership in Google Search Console', fr: 'Suivez les visiteurs de votre boutique avec Google Analytics et vérifiez la propriété dans Google Search Console' })}
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {localText(language, { ar: 'معرّف Google Analytics (GA4)', en: 'Google Analytics ID (GA4)', fr: 'ID Google Analytics (GA4)' })}
                </label>
                <Input
                  value={googleAnalyticsId}
                  onChange={(e) => setGoogleAnalyticsId(e.target.value)}
                  placeholder="G-XXXXXXXXXX"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {localText(language, { ar: 'رمز التحقق من Google Search Console', en: 'Google Search Console verification', fr: 'Vérification Google Search Console' })}
                </label>
                <Input
                  value={googleSiteVerification}
                  onChange={(e) => setGoogleSiteVerification(e.target.value)}
                  placeholder={localText(language, { ar: 'الصق رمز التحقق', en: 'Paste the verification code', fr: 'Collez le code de vérification' })}
                />
              </div>
            </div>
            <div className="flex justify-end mt-3">
              <Button onClick={handleSaveGoogle} disabled={savingGoogle} variant="secondary" className="w-full sm:w-auto">
                {savingGoogle ? localText(language, { ar: 'جاري...', en: 'Saving...', fr: 'Enregistrement...' }) : localText(language, { ar: 'حفظ', en: 'Save', fr: 'Enregistrer' })}
              </Button>
            </div>
            {(storefront.googleAnalyticsId || storefront.googleSiteVerification) && (
              <p className="text-xs text-green-600 mt-2">
                {storefront.googleAnalyticsId && storefront.googleSiteVerification
                  ? localText(language, { ar: 'Google Analytics و Search Console مفعّلان', en: 'Analytics & Search Console active', fr: 'Analytics et Search Console actifs' })
                  : storefront.googleAnalyticsId
                    ? localText(language, { ar: 'Google Analytics مفعّل', en: 'Google Analytics active', fr: 'Google Analytics actif' })
                    : localText(language, { ar: 'Search Console مفعّل', en: 'Search Console active', fr: 'Search Console actif' })}
              </p>
            )}
          </div>

          {/* Help text - collapsible */}
          <details className="bg-slate-50 rounded-xl">
            <summary className="p-3 sm:p-4 text-sm font-medium text-slate-600 cursor-pointer">
              {localText(language, { ar: 'كيفية الحصول على المعرّفات', en: 'How to get these IDs', fr: 'Comment obtenir ces identifiants' })}
            </summary>
            <div className="px-3 sm:px-4 pb-3 sm:pb-4 text-xs sm:text-sm text-slate-600 space-y-3">
              <div>
                <p className="font-medium text-slate-700 mb-1">Google Analytics (GA4)</p>
                <ol className={`list-decimal ${isRTL ? 'mr-4' : 'ml-4'} space-y-1`}>
                  <li>{localText(language, { ar: 'افتح analytics.google.com وأنشئ خاصية (Property)', en: 'Open analytics.google.com and create a Property', fr: 'Ouvrez analytics.google.com et créez une propriété' })}</li>
                  <li>{localText(language, { ar: 'Admin ← Data Streams ← اختر متجرك', en: 'Admin → Data Streams → select your stream', fr: 'Admin → Data Streams → sélectionnez votre flux' })}</li>
                  <li>{localText(language, { ar: 'انسخ Measurement ID (يبدأ بـ G-)', en: 'Copy the Measurement ID (starts with G-)', fr: 'Copiez le Measurement ID (commence par G-)' })}</li>
                </ol>
              </div>
              <div>
                <p className="font-medium text-slate-700 mb-1">Google Search Console</p>
                <ol className={`list-decimal ${isRTL ? 'mr-4' : 'ml-4'} space-y-1`}>
                  <li>{localText(language, { ar: 'افتح search.google.com/search-console وأضف متجرك (URL prefix)', en: 'Open search.google.com/search-console and add your store (URL prefix)', fr: 'Ouvrez search.google.com/search-console et ajoutez votre boutique (préfixe URL)' })}</li>
                  <li>{localText(language, { ar: 'اختر طريقة "HTML tag"', en: 'Choose the "HTML tag" method', fr: 'Choisissez la méthode "HTML tag"' })}</li>
                  <li>{localText(language, { ar: 'انسخ قيمة content والصقها هنا ثم احفظ، وبعدها اضغط Verify في Google', en: 'Copy the content value, paste it here and save, then click Verify in Google', fr: 'Copiez la valeur content, collez-la ici et enregistrez, puis cliquez sur Verify dans Google' })}</li>
                </ol>
              </div>
            </div>
          </details>
        </div>
      </div>
    </Card>
  );
}
