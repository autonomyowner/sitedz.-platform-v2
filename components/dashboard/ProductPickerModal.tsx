'use client'

import { useState, type ReactNode } from 'react'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Doc } from '@/convex/_generated/dataModel'
import { useLanguage } from '@/lib/LanguageContext'
import { getR2PublicUrl } from '@/lib/r2'
import { ToggleSwitch } from '@/components/ui/ToggleSwitch'

interface DeliveryOptions {
  deliveryTo58: boolean
  freeDelivery: boolean
  returnsAccepted: boolean
}

type TemplateType = 'premium' | 'classic' | 'lifestyle-hero' | 'promo' | 'editorial' | 'product-spotlight'

interface ProductPickerModalProps {
  sellerId: string
  onSelect: (product: Doc<'products'>, description: string, deliveryOptions: DeliveryOptions, ctaText: string, templateType: TemplateType) => void
  onClose: () => void
}

export default function ProductPickerModal({ sellerId, onSelect, onClose }: ProductPickerModalProps) {
  const { language, t } = useLanguage()
  const lp = t.landingPages
  const isRTL = language === 'ar'

  const [selectedProduct, setSelectedProduct] = useState<Doc<'products'> | null>(null)
  const [description, setDescription] = useState('')
  const [ctaText, setCtaText] = useState(
    language === 'ar' ? 'اطلب الآن' : language === 'fr' ? 'Commander' : 'Order Now'
  )
  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryOptions>({
    deliveryTo58: true,
    freeDelivery: false,
    returnsAccepted: false,
  })
  const [templateType, setTemplateType] = useState<TemplateType>('premium')

  const products = useQuery(api.products.getProductsBySeller, {
    sellerId: sellerId as any,
  })

  const descPlaceholder = language === 'ar'
    ? 'وصف المنتج: مثلا "تيشرت رياضي قطن 100% مريح بزاف للصيف"'
    : language === 'fr'
    ? 'Decrivez le produit: ex "T-shirt sport 100% coton tres confortable"'
    : 'Describe the product: e.g. "Sport t-shirt 100% cotton very comfortable"'

  const descLabel = language === 'ar'
    ? 'وصف المنتج'
    : language === 'fr'
    ? 'Description du produit'
    : 'Product description'

  const ctaLabel = language === 'ar' ? 'نص زر الطلب' : language === 'fr' ? 'Texte du bouton' : 'CTA button text'

  const deliveryLabel = language === 'ar' ? 'توصيل لكل 58 ولاية' : language === 'fr' ? 'Livraison dans les 58 wilayas' : 'Delivery to 58 wilayas'
  const freeDeliveryLabel = language === 'ar' ? 'توصيل مجاني' : language === 'fr' ? 'Livraison gratuite' : 'Free delivery'
  const returnsLabel = language === 'ar' ? 'إرجاع مقبول' : language === 'fr' ? 'Retours acceptes' : 'Returns accepted'

  const confirmLabel = language === 'ar' ? 'إنشاء الصفحة' : language === 'fr' ? 'Creer la page' : 'Create Page'
  const backLabel = language === 'ar' ? 'رجوع' : language === 'fr' ? 'Retour' : 'Back'

  const templateLabel = language === 'ar' ? 'ستايل الصفحة' : language === 'fr' ? 'Style de page' : 'Page style'
  const popularLabel = language === 'ar' ? 'الأكثر طلباً' : language === 'fr' ? 'Populaire' : 'Popular'

  const templates: {
    key: TemplateType
    title: string
    desc: string
    tag: string
    badge?: string
    preview: ReactNode
  }[] = [
    {
      key: 'premium',
      title: language === 'ar' ? 'بسيط' : language === 'fr' ? 'Simple' : 'Simple',
      desc: language === 'ar' ? 'تصميم عصري بصورة كبيرة' : language === 'fr' ? 'Hero moderne, grande image' : 'Modern hero, big image',
      tag: language === 'ar' ? 'عام' : language === 'fr' ? 'Polyvalent' : 'All-round',
      preview: (
        <div className="h-full w-full p-2 flex flex-col gap-1.5" style={{ background: '#fff' }}>
          <div className="flex-1 rounded-md" style={{ background: 'linear-gradient(135deg,#eaf2fb,#e8eef5)' }} />
          <div className="h-1.5 w-3/5 rounded" style={{ background: '#d9dde2' }} />
          <div className="h-3 rounded" style={{ background: '#F7941D' }} />
        </div>
      ),
    },
    {
      key: 'classic',
      title: language === 'ar' ? 'كلاسيك COD' : language === 'fr' ? 'Classique COD' : 'Classic COD',
      desc: language === 'ar' ? 'صور متتالية، بسيط ومركّز' : language === 'fr' ? 'Images empilées, simple' : 'Stacked images, focused',
      tag: language === 'ar' ? 'ملابس' : language === 'fr' ? 'Mode' : 'Fashion',
      preview: (
        <div className="h-full w-full flex flex-col" style={{ background: '#fff' }}>
          <div className="h-2.5" style={{ background: '#F7941D' }} />
          <div className="flex-1 p-2 flex flex-col gap-1.5">
            <div className="flex-1 rounded-md" style={{ background: '#eceae6' }} />
            <div className="h-1.5 w-2/5 rounded" style={{ background: '#F7941D' }} />
            <div className="h-2.5 rounded" style={{ background: '#22B14C' }} />
          </div>
        </div>
      ),
    },
    {
      key: 'lifestyle-hero',
      title: language === 'ar' ? 'لايفستايل' : language === 'fr' ? 'Lifestyle' : 'Premium Lifestyle',
      desc: language === 'ar' ? 'صورة كبيرة، تصميم ناعم وراقي' : language === 'fr' ? 'Photo plein cadre, doux et premium' : 'Full-bleed photo, soft & premium',
      tag: language === 'ar' ? 'تجميل' : language === 'fr' ? 'Beauté' : 'Beauty',
      badge: popularLabel,
      preview: (
        <div className="h-full w-full p-2 flex items-center justify-center" style={{ background: 'linear-gradient(160deg,#d8f3ea,#eaf6ff)' }}>
          <div className="w-8 h-10 rounded-lg" style={{ background: '#fff', boxShadow: '0 6px 12px rgba(0,84,166,.18)' }} />
        </div>
      ),
    },
    {
      key: 'promo',
      title: language === 'ar' ? 'برومو قوي' : language === 'fr' ? 'Promo' : 'Bold Promo',
      desc: language === 'ar' ? 'تخفيض، عدّاد، ضغط الستوك' : language === 'fr' ? 'Remise, compte à rebours, stock' : 'Discount, countdown, stock urgency',
      tag: language === 'ar' ? 'إعلانات' : language === 'fr' ? 'Pub' : 'Ad traffic',
      preview: (
        <div className="h-full w-full flex flex-col items-center justify-center gap-1" style={{ background: 'linear-gradient(135deg,#F7941D,#f76b1d)' }}>
          <span className="font-extrabold text-white text-lg leading-none" style={{ fontFamily: 'var(--font-outfit)' }}>-50%</span>
          <span className="text-[8px] font-bold text-white px-2 py-0.5 rounded" style={{ background: '#0054A6' }}>DEAL</span>
        </div>
      ),
    },
    {
      key: 'editorial',
      title: language === 'ar' ? 'إيديتوريال' : language === 'fr' ? 'Éditorial' : 'Editorial Luxe',
      desc: language === 'ar' ? 'مجلة فاخرة، خط راقٍ، ذهبي' : language === 'fr' ? 'Magazine luxe, serif, doré' : 'Luxury magazine, serif, gold',
      tag: language === 'ar' ? 'فخامة' : language === 'fr' ? 'Luxe' : 'Luxury',
      preview: (
        <div className="h-full w-full flex flex-col items-center justify-center gap-1" style={{ background: '#f4efe6' }}>
          <span className="text-[9px]" style={{ letterSpacing: '0.2em', color: '#9a8f6f', fontFamily: 'var(--font-outfit)' }}>PARFUM</span>
          <span className="text-2xl leading-none" style={{ fontFamily: 'var(--font-bodoni), Georgia, serif', color: '#26221d' }}>Aa</span>
          <span style={{ width: 20, height: 1, background: '#bcae8e' }} />
        </div>
      ),
    },
    {
      key: 'product-spotlight',
      title: language === 'ar' ? 'سبوتلايت غامق' : language === 'fr' ? 'Dark Spotlight' : 'Dark Spotlight',
      desc: language === 'ar' ? 'خلفية سوداء، إضاءة نيون، مواصفات' : language === 'fr' ? 'Fond noir, néon, specs' : 'Black theme, neon glow, specs',
      tag: language === 'ar' ? 'تكنولوجيا' : language === 'fr' ? 'Tech' : 'Tech',
      preview: (
        <div className="h-full w-full flex items-center justify-center relative overflow-hidden" style={{ background: 'radial-gradient(circle at 50% 60%,#123,#0a0a0a 70%)' }}>
          <div className="absolute rounded-full" style={{ width: 40, height: 40, background: '#00AEEF', filter: 'blur(16px)', opacity: 0.55 }} />
          <div className="relative w-8 h-8 rounded-lg" style={{ background: 'rgba(255,255,255,.06)', border: '1px solid rgba(0,174,239,.5)' }} />
        </div>
      ),
    },
  ]

  // Pre-fill description when product is selected
  const handleSelectProduct = (product: Doc<'products'>) => {
    setSelectedProduct(product)
    setDescription((product as any).description || '')
  }

  // Step 2: Details input after picking product
  if (selectedProduct) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/50" onClick={onClose} />
        <div className="relative bg-white rounded-2xl w-full max-w-lg overflow-hidden max-h-[90vh] overflow-y-auto">
          {/* Header with selected product */}
          <div className="p-6 border-b border-slate-100">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
                {selectedProduct.imageKeys?.[0] ? (
                  <img
                    src={getR2PublicUrl(selectedProduct.imageKeys[0])}
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">--</div>
                )}
              </div>
              <div>
                <p className="font-bold text-slate-900">{selectedProduct.name}</p>
                <p className="text-sm text-slate-500">
                  {(selectedProduct.salePrice || selectedProduct.price).toLocaleString()} DZD
                </p>
              </div>
            </div>

            {/* Description */}
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {descLabel}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={descPlaceholder}
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0054A6]/30 resize-none"
              dir={isRTL ? 'rtl' : 'ltr'}
            />

            {/* CTA text */}
            <label className="block text-sm font-medium text-slate-700 mb-2 mt-4">
              {ctaLabel}
            </label>
            <input
              type="text"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0054A6]/30"
              dir={isRTL ? 'rtl' : 'ltr'}
            />

            {/* Delivery toggles */}
            <div className="mt-5 space-y-3">
              {([
                { key: 'deliveryTo58' as const, label: deliveryLabel },
                { key: 'freeDelivery' as const, label: freeDeliveryLabel },
                { key: 'returnsAccepted' as const, label: returnsLabel },
              ]).map(({ key, label }) => (
                <label key={key} className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm text-slate-700">{label}</span>
                  <ToggleSwitch
                    checked={deliveryOptions[key]}
                    onChange={() => setDeliveryOptions(prev => ({ ...prev, [key]: !prev[key] }))}
                    color="#0054A6"
                    ariaLabel={label}
                  />
                </label>
              ))}
            </div>

            {/* Template picker */}
            <div className="mt-5">
              <label className="block text-sm font-medium text-slate-700 mb-2">{templateLabel}</label>
              <div className="grid grid-cols-2 gap-2.5">
                {templates.map((tpl) => {
                  const selected = templateType === tpl.key
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => setTemplateType(tpl.key)}
                      className="relative text-start rounded-xl border-2 overflow-hidden transition-colors"
                      style={{
                        borderColor: selected ? '#0054A6' : '#e2e8f0',
                        backgroundColor: '#ffffff',
                        boxShadow: selected ? '0 8px 20px -10px rgba(0,84,166,0.45)' : 'none',
                      }}
                    >
                      {tpl.badge && (
                        <span
                          className="absolute top-1.5 z-10 text-[9px] font-bold uppercase tracking-wide text-white px-1.5 py-0.5 rounded-full"
                          style={{ background: '#22B14C', [isRTL ? 'left' : 'right']: '0.375rem' }}
                        >
                          {tpl.badge}
                        </span>
                      )}
                      {selected && (
                        <span
                          className="absolute top-1.5 z-10 w-4 h-4 rounded-full flex items-center justify-center"
                          style={{ background: '#0054A6', [isRTL ? 'right' : 'left']: '0.375rem' }}
                        >
                          <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l4 4 10-11" /></svg>
                        </span>
                      )}
                      {/* mini preview */}
                      <div className="h-[68px] w-full border-b" style={{ borderColor: '#eef0f2' }}>{tpl.preview}</div>
                      <div className="p-2.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[12.5px] font-bold text-slate-900 leading-tight">{tpl.title}</span>
                          <span className="flex-shrink-0 text-[9px] font-semibold text-[#0054A6] bg-[#eaf2fb] px-1.5 py-0.5 rounded-full">{tpl.tag}</span>
                        </div>
                        <span className="block text-[11px] text-slate-500 mt-1 leading-snug">{tpl.desc}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="p-4 flex gap-3">
            <button
              onClick={() => setSelectedProduct(null)}
              className="flex-1 py-2.5 text-slate-600 hover:text-slate-900 font-medium border border-slate-200 rounded-xl transition-colors"
            >
              {backLabel}
            </button>
            <button
              onClick={() => onSelect(selectedProduct, description, deliveryOptions, ctaText, templateType)}
              className="flex-1 py-2.5 bg-[#0054A6] text-white rounded-xl font-medium hover:bg-[#004590] transition-colors"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Step 1: Pick product
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'var(--font-outfit)' }}>
            {lp?.pickProduct || 'Pick a Product'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">{lp?.pickProductDesc || 'Choose a product to create a landing page for'}</p>
        </div>

        <div className="p-4 overflow-y-auto max-h-[60vh]">
          {!products ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <p className="text-center text-slate-500 py-8">{lp?.noProducts || 'No products found.'}</p>
          ) : (
            <div className="space-y-2">
              {products
                .filter((p) => p.showOnStorefront && p.status !== 'out_of_stock')
                .map((product) => (
                  <button
                    key={product._id}
                    onClick={() => handleSelectProduct(product)}
                    className="w-full flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors text-left"
                  >
                    <div className="w-16 h-16 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
                      {product.imageKeys?.[0] ? (
                        <img
                          src={getR2PublicUrl(product.imageKeys[0])}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                          No image
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 truncate">{product.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {product.salePrice ? (
                          <>
                            <span className="text-sm font-bold text-[#F7941D]">
                              {product.salePrice.toLocaleString()} DZD
                            </span>
                            <span className="text-xs text-slate-400 line-through">
                              {product.price.toLocaleString()} DZD
                            </span>
                          </>
                        ) : (
                          <span className="text-sm font-bold text-slate-700">
                            {product.price.toLocaleString()} DZD
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-slate-400 text-lg">&rarr;</span>
                  </button>
                ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-100">
          <button
            onClick={onClose}
            className="w-full py-2.5 text-slate-600 hover:text-slate-900 font-medium transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
