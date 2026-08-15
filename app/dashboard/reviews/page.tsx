'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useLanguage } from '@/lib/LanguageContext'
import { localText } from '@/lib/translations'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import Card from '@/components/ui/Card'
import StarRating from '@/components/storefront/StarRating'
import type { Id } from '@/convex/_generated/dataModel'

type Tab = 'pending' | 'published'

export default function ReviewsPage() {
  const { language } = useLanguage()
  const isRTL = language === 'ar'
  const seller = useQuery(api.sellers.getCurrentSellerProfile)
  const products = useQuery(api.products.getProducts)
  const pending = useQuery(api.reviews.getMyPendingReviews)
  const approved = useQuery(api.reviews.getMyApprovedReviews)

  const approveReview = useMutation(api.reviews.approveReview)
  const rejectReview = useMutation(api.reviews.rejectReview)
  const deleteReview = useMutation(api.reviews.deleteReview)

  const [tab, setTab] = useState<Tab>('pending')
  const [busy, setBusy] = useState<string | null>(null)

  const productName = useMemo(() => {
    const map = new Map<string, string>()
    ;(products || []).forEach((p) => map.set(p._id, p.name))
    return (id: Id<'products'>) => map.get(id) || localText(language, { ar: 'منتج', en: 'Product', fr: 'Produit' })
  }, [products, language])

  const list = tab === 'pending' ? pending : approved

  const run = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id)
    try { await fn() } catch (e) { console.error(e) } finally { setBusy(null) }
  }

  const title = localText(language, { ar: 'تقييمات المنتجات', en: 'Product Reviews', fr: 'Avis sur les produits' })

  return (
    <DashboardLayout seller={seller} title={title}>
      <div dir={isRTL ? 'rtl' : 'ltr'} className="max-w-3xl">
        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setTab('pending')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'pending' ? 'bg-[#0054A6] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {localText(language, { ar: 'بانتظار المراجعة', en: 'Pending', fr: 'En attente' })}
            {pending && pending.length > 0 && (
              <span className="ms-2 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#F7941D] text-white text-xs">
                {pending.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('published')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'published' ? 'bg-[#0054A6] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {localText(language, { ar: 'منشورة', en: 'Published', fr: 'Publiés' })}
          </button>
        </div>

        {list === undefined ? (
          <p className="text-slate-400 text-sm">{localText(language, { ar: 'جاري التحميل...', en: 'Loading...', fr: 'Chargement...' })}</p>
        ) : list.length === 0 ? (
          <Card>
            <p className="text-center py-8 text-slate-500 text-sm">
              {tab === 'pending'
                ? localText(language, { ar: 'ما كاش تقييمات بانتظار المراجعة.', en: 'No reviews awaiting moderation.', fr: 'Aucun avis en attente.' })
                : localText(language, { ar: 'ما كاش تقييمات منشورة بعد.', en: 'No published reviews yet.', fr: 'Aucun avis publié.' })}
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {list.map((r) => (
              <Card key={r._id}>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900">{r.customerName}</span>
                    {r.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                        ✓ {localText(language, { ar: 'شراء موثّق', en: 'Verified', fr: 'Vérifié' })}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">· {productName(r.productId)}</span>
                  </div>
                  <StarRating value={r.rating} size={16} color="#F7941D" />
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{r.comment}</p>
                  <div className="flex gap-2 pt-1">
                    {tab === 'pending' ? (
                      <>
                        <button
                          disabled={busy === r._id}
                          onClick={() => run(r._id, () => approveReview({ reviewId: r._id }))}
                          className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-[#22B14C] hover:opacity-90 disabled:opacity-60"
                        >
                          {localText(language, { ar: 'موافقة ونشر', en: 'Approve', fr: 'Approuver' })}
                        </button>
                        <button
                          disabled={busy === r._id}
                          onClick={() => run(r._id, () => rejectReview({ reviewId: r._id }))}
                          className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-60"
                        >
                          {localText(language, { ar: 'رفض', en: 'Reject', fr: 'Rejeter' })}
                        </button>
                      </>
                    ) : (
                      <button
                        disabled={busy === r._id}
                        onClick={() => run(r._id, () => deleteReview({ reviewId: r._id }))}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-60"
                      >
                        {localText(language, { ar: 'حذف', en: 'Delete', fr: 'Supprimer' })}
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
