'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { useLanguage } from '@/lib/LanguageContext';
import { localText, type Language } from '@/lib/translations';
import StarRating from './StarRating';

interface ProductReviewsProps {
  slug: string;
  productId: string;
  accentColor?: string;
}

function relativeDate(ts: number, language: Language): string {
  const diff = Date.now() - ts;
  const day = 86400000;
  const days = Math.floor(diff / day);
  if (days <= 0) return localText(language, { ar: 'اليوم', en: 'Today', fr: "Aujourd'hui" });
  if (days === 1) return localText(language, { ar: 'البارح', en: 'Yesterday', fr: 'Hier' });
  if (days < 30) return localText(language, { ar: `من ${days} أيام`, en: `${days} days ago`, fr: `il y a ${days} jours` });
  const months = Math.floor(days / 30);
  return localText(language, { ar: `من ${months} شهر`, en: `${months} mo ago`, fr: `il y a ${months} mois` });
}

export default function ProductReviews({ slug, productId, accentColor = '#F7941D' }: ProductReviewsProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';

  const data = useQuery(api.reviews.getProductReviews, {
    slug,
    productId: productId as Id<'products'>,
  });
  const createReview = useMutation(api.reviews.createReview);

  const [sessionId, setSessionId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let id = localStorage.getItem('sitedz-review-session');
    if (!id) {
      id = `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('sitedz-review-session', id);
    }
    setSessionId(id);
  }, []);

  // Hidden entirely unless the seller enabled reviews.
  if (data && !data.enabled) return null;

  const handleSubmit = async () => {
    setError('');
    if (!name.trim()) {
      setError(localText(language, { ar: 'دخّل سميتك', en: 'Enter your name', fr: 'Entrez votre nom' }));
      return;
    }
    if (rating < 1) {
      setError(localText(language, { ar: 'اختار التنقيط (نجوم)', en: 'Pick a rating', fr: 'Choisissez une note' }));
      return;
    }
    if (!comment.trim()) {
      setError(localText(language, { ar: 'اكتب رأيك', en: 'Write your review', fr: 'Écrivez votre avis' }));
      return;
    }
    setSubmitting(true);
    try {
      await createReview({
        slug,
        productId: productId as Id<'products'>,
        customerName: name.trim(),
        rating,
        comment: comment.trim(),
        phone: phone.trim() || undefined,
        sessionId,
      });
      setSubmitted(true);
      setShowForm(false);
      setName('');
      setRating(0);
      setComment('');
      setPhone('');
    } catch (e) {
      setError(e instanceof Error ? e.message : localText(language, { ar: 'فشل الإرسال', en: 'Failed to submit', fr: 'Échec' }));
    } finally {
      setSubmitting(false);
    }
  };

  if (!data) return null;

  const { reviews, ratingAvg, ratingCount } = data;

  return (
    <section className="mt-12 border-t border-black/10 pt-8" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">
            {localText(language, { ar: 'آراء الزبائن', en: 'Customer Reviews', fr: 'Avis clients' })}
          </h2>
          {ratingCount > 0 && (
            <div className="flex items-center gap-2">
              <StarRating value={ratingAvg} size={18} color={accentColor} />
              <span className="text-sm text-gray-600">
                {ratingAvg.toFixed(1)} · {ratingCount}{' '}
                {localText(language, { ar: 'تقييم', en: 'reviews', fr: 'avis' })}
              </span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => { setShowForm((s) => !s); setSubmitted(false); }}
          className="text-sm font-medium px-4 py-2 rounded-lg text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: accentColor }}
        >
          {localText(language, { ar: 'اكتب تقييمك', en: 'Write a review', fr: 'Donner un avis' })}
        </button>
      </div>

      {submitted && (
        <div className="mb-6 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          {localText(language, {
            ar: 'شكراً خويا! تقييمك راح يبان بعد المراجعة 🙏',
            en: 'Thank you! Your review will appear after moderation.',
            fr: 'Merci ! Votre avis apparaîtra après modération.',
          })}
        </div>
      )}

      {showForm && (
        <div className="mb-8 rounded-xl border border-black/10 p-5 bg-gray-50">
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">
              {localText(language, { ar: 'التنقيط', en: 'Rating', fr: 'Note' })}
            </label>
            <StarRating value={rating} interactive onChange={setRating} size={28} color={accentColor} />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">
              {localText(language, { ar: 'سميتك', en: 'Your name', fr: 'Votre nom' })}
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
              placeholder={localText(language, { ar: 'سميتك الكامل', en: 'Full name', fr: 'Nom complet' })}
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">
              {localText(language, { ar: 'رأيك في المنتج', en: 'Your review', fr: 'Votre avis' })}
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={1000}
              className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
              placeholder={localText(language, { ar: 'واش جابلك المنتج؟', en: 'How was the product?', fr: 'Comment était le produit ?' })}
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">
              {localText(language, { ar: 'رقم الهاتف (اختياري)', en: 'Phone (optional)', fr: 'Téléphone (optionnel)' })}
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
              placeholder="05/06/07..."
            />
            <p className="mt-1 text-xs text-gray-500">
              {localText(language, {
                ar: 'رقمك يبقى خاص — كيخدم برك باش نأكدو بلي شريت، وتاخد علامة "شراء موثّق".',
                en: 'Your phone stays private — used only to verify your purchase and add a "Verified" badge.',
                fr: 'Votre numéro reste privé — sert uniquement à vérifier votre achat.',
              })}
            </p>
          </div>
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="text-sm font-medium px-5 py-2.5 rounded-lg text-white disabled:opacity-60"
            style={{ backgroundColor: accentColor }}
          >
            {submitting
              ? localText(language, { ar: 'جاري الإرسال...', en: 'Submitting...', fr: 'Envoi...' })
              : localText(language, { ar: 'أرسل التقييم', en: 'Submit review', fr: "Envoyer l'avis" })}
          </button>
        </div>
      )}

      {reviews.length === 0 ? (
        <p className="text-sm text-gray-500">
          {localText(language, {
            ar: 'مازال حتى تقييم. كون أول واحد تشارك رأيك!',
            en: 'No reviews yet. Be the first to share!',
            fr: 'Aucun avis pour le moment. Soyez le premier !',
          })}
        </p>
      ) : (
        <ul className="space-y-5">
          {reviews.map((r) => (
            <li key={r._id} className="border-b border-black/5 pb-5 last:border-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="font-medium text-sm">{r.customerName}</span>
                {r.isVerifiedPurchase && (
                  <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                    ✓ {localText(language, { ar: 'شراء موثّق', en: 'Verified purchase', fr: 'Achat vérifié' })}
                  </span>
                )}
                <span className="text-xs text-gray-400">· {relativeDate(r.createdAt, language)}</span>
              </div>
              <StarRating value={r.rating} size={14} color={accentColor} />
              <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">{r.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
