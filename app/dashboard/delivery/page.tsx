'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useLanguage } from '@/lib/LanguageContext'
import { localText } from '@/lib/translations'
import { useCurrentSeller } from '@/hooks/useCurrentSeller'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import { useToast, ToastViewport } from '@/components/ui/Toast'

type PricingRow = {
  wilayaCode: string
  name: string
  nameAr: string
  homePrice?: number
  officePrice?: number
  isEnabled: boolean
  orderCount: number
}

type StatusFilter = 'all' | 'enabled' | 'disabled'
type TypeFilter = 'all' | 'home' | 'office'
type PriceField = 'homePrice' | 'officePrice'

// "" = cleared (no manual price); otherwise must parse to a non-negative integer.
function parsePrice(raw: string): { ok: true; value: number | undefined } | { ok: false } {
  const trimmed = raw.trim()
  if (trimmed === '') return { ok: true, value: undefined }
  if (!/^\d+$/.test(trimmed)) return { ok: false }
  const n = parseInt(trimmed, 10)
  if (!Number.isInteger(n) || n < 0) return { ok: false }
  return { ok: true, value: n }
}

function PencilIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
    </svg>
  )
}

// Inline-editable price cell: click the value (or pencil) to edit, Enter/blur
// saves, Escape cancels. In bulk mode it's always an input bound to the draft.
function PriceCell({
  value,
  bulkMode,
  draft,
  invalid,
  onDraftChange,
  onCommit,
  currency,
}: {
  value?: number
  bulkMode: boolean
  draft: string
  invalid: boolean
  onDraftChange: (v: string) => void
  onCommit: (raw: string) => boolean // returns true if accepted (closes editor)
  currency: string
}) {
  const [editing, setEditing] = useState(false)
  const [editValue, setEditValue] = useState('')
  const cancelledRef = useRef(false)

  const inputClass = (bad: boolean) =>
    `w-24 px-2 py-1.5 rounded-lg border text-sm text-center focus:outline-none focus:ring-2 ${
      bad
        ? 'border-red-400 ring-red-200 bg-red-50'
        : 'border-slate-300 focus:ring-[#00AEEF]/40 focus:border-[#00AEEF]'
    }`

  if (bulkMode) {
    return (
      <input
        type="text"
        inputMode="numeric"
        value={draft}
        onChange={(e) => onDraftChange(e.target.value)}
        className={inputClass(invalid)}
        dir="ltr"
        placeholder="—"
      />
    )
  }

  if (editing) {
    return (
      <input
        type="text"
        inputMode="numeric"
        autoFocus
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (onCommit(editValue)) setEditing(false)
          } else if (e.key === 'Escape') {
            cancelledRef.current = true
            setEditing(false)
          }
        }}
        onBlur={() => {
          if (cancelledRef.current) {
            cancelledRef.current = false
            return
          }
          if (onCommit(editValue)) setEditing(false)
          else setEditing(false) // invalid on blur: discard instead of trapping focus
        }}
        className={inputClass(false)}
        dir="ltr"
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => {
        setEditValue(value !== undefined ? String(value) : '')
        setEditing(true)
      }}
      className="group inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
    >
      <span className={value !== undefined ? 'font-medium text-slate-900' : 'text-slate-400'} dir="ltr">
        {value !== undefined ? `${value} ${currency}` : '—'}
      </span>
      <PencilIcon className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#0054A6] transition-colors" />
    </button>
  )
}

export default function DeliveryPricingPage() {
  const router = useRouter()
  const { t, language } = useLanguage()
  const { seller, isLoading, isAuthenticated } = useCurrentSeller()
  const { toasts, showToast } = useToast()

  const rows = useQuery(
    api.deliveryPricing.getMyDeliveryPricing,
    isAuthenticated ? {} : 'skip'
  ) as PricingRow[] | undefined

  const setPricing = useMutation(api.deliveryPricing.setWilayaPricing).withOptimisticUpdate(
    (localStore, args) => {
      const current = localStore.getQuery(api.deliveryPricing.getMyDeliveryPricing, {})
      if (!current) return
      localStore.setQuery(
        api.deliveryPricing.getMyDeliveryPricing,
        {},
        current.map((r) =>
          r.wilayaCode === args.wilayaCode
            ? { ...r, homePrice: args.homePrice, officePrice: args.officePrice, isEnabled: args.isEnabled }
            : r
        )
      )
    }
  )

  const bulkSetPricing = useMutation(api.deliveryPricing.bulkSetPricing).withOptimisticUpdate(
    (localStore, args) => {
      const current = localStore.getQuery(api.deliveryPricing.getMyDeliveryPricing, {})
      if (!current) return
      const byCode = new Map(args.rows.map((r) => [r.wilayaCode, r]))
      localStore.setQuery(
        api.deliveryPricing.getMyDeliveryPricing,
        {},
        current.map((r) => {
          const next = byCode.get(r.wilayaCode)
          return next
            ? { ...r, homePrice: next.homePrice, officePrice: next.officePrice, isEnabled: next.isEnabled }
            : r
        })
      )
    }
  )

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')

  // Bulk edit mode: drafts hold raw input strings per wilaya per field.
  const [bulkMode, setBulkMode] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, { home: string; office: string }>>({})
  const [invalidCells, setInvalidCells] = useState<Set<string>>(new Set()) // "16:home"
  const [savingBulk, setSavingBulk] = useState(false)

  // "Apply to all" helper
  const [applyPrice, setApplyPrice] = useState('')
  const [applyHome, setApplyHome] = useState(true)
  const [applyOffice, setApplyOffice] = useState(false)

  const dz = localText(language, { ar: 'دج', en: 'DZD', fr: 'DA' })
  const savedMsg = localText(language, { ar: 'تم الحفظ بنجاح', en: 'Saved successfully', fr: 'Enregistré avec succès' })
  const saveFailedMsg = localText(language, { ar: 'فشل الحفظ، حاول مرة أخرى', en: 'Save failed, please try again', fr: 'Échec de l\'enregistrement, réessayez' })
  const invalidPriceMsg = localText(language, {
    ar: 'السعر يجب أن يكون رقماً صحيحاً موجباً',
    en: 'Price must be a non-negative whole number',
    fr: 'Le prix doit être un nombre entier positif',
  })

  const filteredRows = useMemo(() => {
    if (!rows) return []
    return rows.filter((r) => {
      if (statusFilter === 'enabled' && !r.isEnabled) return false
      if (statusFilter === 'disabled' && r.isEnabled) return false
      if (typeFilter === 'home' && r.homePrice === undefined) return false
      if (typeFilter === 'office' && r.officePrice === undefined) return false
      return true
    })
  }, [rows, statusFilter, typeFilter])

  useEffect(() => {
    if (!isLoading && !isAuthenticated) window.location.href = '/login'
  }, [isLoading, isAuthenticated])

  if (isLoading || seller === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">{t.dashboard.loading}</div>
      </div>
    )
  }
  if (seller === null && isAuthenticated) {
    router.push('/onboarding')
    return null
  }

  const saveRow = async (row: PricingRow, patch: Partial<Pick<PricingRow, 'homePrice' | 'officePrice' | 'isEnabled'>>) => {
    try {
      await setPricing({
        wilayaCode: row.wilayaCode,
        homePrice: 'homePrice' in patch ? patch.homePrice : row.homePrice,
        officePrice: 'officePrice' in patch ? patch.officePrice : row.officePrice,
        isEnabled: patch.isEnabled ?? row.isEnabled,
      })
      showToast('success', savedMsg)
    } catch {
      showToast('error', saveFailedMsg)
    }
  }

  const commitInlinePrice = (row: PricingRow, field: PriceField, raw: string): boolean => {
    const parsed = parsePrice(raw)
    if (!parsed.ok) {
      showToast('error', invalidPriceMsg)
      return false
    }
    if (parsed.value === (field === 'homePrice' ? row.homePrice : row.officePrice)) return true
    void saveRow(row, { [field]: parsed.value })
    return true
  }

  const enterBulkMode = () => {
    if (!rows) return
    const next: Record<string, { home: string; office: string }> = {}
    for (const r of rows) {
      next[r.wilayaCode] = {
        home: r.homePrice !== undefined ? String(r.homePrice) : '',
        office: r.officePrice !== undefined ? String(r.officePrice) : '',
      }
    }
    setDrafts(next)
    setInvalidCells(new Set())
    setBulkMode(true)
  }

  const exitBulkMode = () => {
    setBulkMode(false)
    setDrafts({})
    setInvalidCells(new Set())
  }

  const saveAllBulk = async () => {
    if (!rows) return
    const bad = new Set<string>()
    const changed: { wilayaCode: string; homePrice?: number; officePrice?: number; isEnabled: boolean }[] = []

    for (const r of rows) {
      const draft = drafts[r.wilayaCode]
      if (!draft) continue
      const home = parsePrice(draft.home)
      const office = parsePrice(draft.office)
      if (!home.ok) bad.add(`${r.wilayaCode}:home`)
      if (!office.ok) bad.add(`${r.wilayaCode}:office`)
      if (!home.ok || !office.ok) continue
      if (home.value !== r.homePrice || office.value !== r.officePrice) {
        changed.push({ wilayaCode: r.wilayaCode, homePrice: home.value, officePrice: office.value, isEnabled: r.isEnabled })
      }
    }

    setInvalidCells(bad)
    if (bad.size > 0) {
      showToast('error', invalidPriceMsg)
      return
    }
    if (changed.length === 0) {
      exitBulkMode()
      return
    }

    setSavingBulk(true)
    try {
      await bulkSetPricing({ rows: changed })
      showToast('success', savedMsg)
      exitBulkMode()
    } catch {
      showToast('error', saveFailedMsg)
    } finally {
      setSavingBulk(false)
    }
  }

  const applyToAll = async () => {
    if (!rows) return
    const parsed = parsePrice(applyPrice)
    if (!parsed.ok || parsed.value === undefined) {
      showToast('error', invalidPriceMsg)
      return
    }
    if (!applyHome && !applyOffice) return
    const price = parsed.value

    if (bulkMode) {
      // Fill the drafts so the seller can still tweak before "Save all".
      setDrafts((prev) => {
        const next = { ...prev }
        for (const r of rows) {
          const d = next[r.wilayaCode] ?? { home: '', office: '' }
          next[r.wilayaCode] = {
            home: applyHome ? String(price) : d.home,
            office: applyOffice ? String(price) : d.office,
          }
        }
        return next
      })
      return
    }

    try {
      await bulkSetPricing({
        rows: rows.map((r) => ({
          wilayaCode: r.wilayaCode,
          homePrice: applyHome ? price : r.homePrice,
          officePrice: applyOffice ? price : r.officePrice,
          isEnabled: r.isEnabled,
        })),
      })
      showToast('success', savedMsg)
    } catch {
      showToast('error', saveFailedMsg)
    }
  }

  const title = localText(language, { ar: 'أسعار التوصيل', en: 'Delivery Pricing', fr: 'Tarifs de livraison' })
  const subtitle = localText(language, {
    ar: 'حدد سعر التوصيل للمنزل والمكتب لكل ولاية',
    en: 'Set home and office delivery prices per wilaya',
    fr: 'Définissez les tarifs de livraison à domicile et au bureau par wilaya',
  })

  return (
    <DashboardLayout seller={seller} title={title} subtitle={subtitle}>
      <div className="space-y-4">
        {/* Toolbar: filters + bulk actions */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
          >
            <option value="all">{localText(language, { ar: 'كل الحالات', en: 'All statuses', fr: 'Tous les statuts' })}</option>
            <option value="enabled">{localText(language, { ar: 'مفعّلة', en: 'Enabled', fr: 'Activées' })}</option>
            <option value="disabled">{localText(language, { ar: 'معطّلة', en: 'Disabled', fr: 'Désactivées' })}</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
          >
            <option value="all">{localText(language, { ar: 'كل أنواع التوصيل', en: 'All delivery types', fr: 'Tous les types' })}</option>
            <option value="home">{localText(language, { ar: 'سعر منزل محدد', en: 'Home price set', fr: 'Prix domicile défini' })}</option>
            <option value="office">{localText(language, { ar: 'سعر مكتب محدد', en: 'Office price set', fr: 'Prix bureau défini' })}</option>
          </select>

          <div className="ms-auto flex items-center gap-2">
            {bulkMode ? (
              <>
                <button
                  onClick={saveAllBulk}
                  disabled={savingBulk}
                  className="px-4 py-2 rounded-lg bg-[#22B14C] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50"
                >
                  {savingBulk
                    ? localText(language, { ar: 'جاري الحفظ...', en: 'Saving...', fr: 'Enregistrement...' })
                    : localText(language, { ar: 'حفظ الكل', en: 'Save all', fr: 'Tout enregistrer' })}
                </button>
                <button
                  onClick={exitBulkMode}
                  disabled={savingBulk}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-sm hover:bg-slate-50 disabled:opacity-50"
                >
                  {localText(language, { ar: 'إلغاء', en: 'Cancel', fr: 'Annuler' })}
                </button>
              </>
            ) : (
              <button
                onClick={enterBulkMode}
                className="px-4 py-2 rounded-lg bg-[#0054A6] text-white text-sm font-medium hover:opacity-90"
              >
                {localText(language, { ar: 'تعديل جماعي', en: 'Bulk edit', fr: 'Édition groupée' })}
              </button>
            )}
          </div>
        </div>

        {/* Apply-to-all helper */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-slate-700">
            {localText(language, { ar: 'تطبيق سعر على كل الولايات:', en: 'Apply one price to all wilayas:', fr: 'Appliquer un prix à toutes les wilayas :' })}
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={applyPrice}
            onChange={(e) => setApplyPrice(e.target.value)}
            placeholder={dz}
            className="w-28 px-3 py-2 rounded-lg border border-slate-300 text-sm text-center focus:outline-none focus:ring-2 focus:ring-[#00AEEF]/40"
            dir="ltr"
          />
          <label className="flex items-center gap-1.5 text-sm text-slate-600">
            <input type="checkbox" checked={applyHome} onChange={(e) => setApplyHome(e.target.checked)} className="rounded" />
            {localText(language, { ar: 'سعر المنزل', en: 'Home price', fr: 'Prix domicile' })}
          </label>
          <label className="flex items-center gap-1.5 text-sm text-slate-600">
            <input type="checkbox" checked={applyOffice} onChange={(e) => setApplyOffice(e.target.checked)} className="rounded" />
            {localText(language, { ar: 'سعر المكتب', en: 'Office price', fr: 'Prix bureau' })}
          </label>
          <button
            onClick={applyToAll}
            disabled={!applyPrice.trim() || (!applyHome && !applyOffice)}
            className="px-4 py-2 rounded-lg bg-[#F7941D] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {localText(language, { ar: 'تطبيق', en: 'Apply', fr: 'Appliquer' })}
          </button>
          {bulkMode && (
            <span className="text-xs text-slate-400">
              {localText(language, {
                ar: 'في وضع التعديل الجماعي، التطبيق يملأ الحقول فقط — اضغط "حفظ الكل" للتأكيد',
                en: 'In bulk mode this only fills the fields — press "Save all" to confirm',
                fr: 'En mode groupé, cela remplit seulement les champs — appuyez sur « Tout enregistrer »',
              })}
            </span>
          )}
        </div>

        {/* Pricing table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <th className="px-4 py-3 text-start font-medium">
                    {localText(language, { ar: 'الولاية', en: 'Wilaya', fr: 'Wilaya' })}
                  </th>
                  <th className="px-4 py-3 text-center font-medium">
                    {localText(language, { ar: `سعر التوصيل للمنزل (${dz})`, en: `Home delivery (${dz})`, fr: `Livraison domicile (${dz})` })}
                  </th>
                  <th className="px-4 py-3 text-center font-medium">
                    {localText(language, { ar: `سعر التوصيل للمكتب (${dz})`, en: `Office delivery (${dz})`, fr: `Livraison bureau (${dz})` })}
                  </th>
                  <th className="px-4 py-3 text-center font-medium">
                    {localText(language, { ar: 'الطلبات المستلمة', en: 'Received orders', fr: 'Commandes reçues' })}
                  </th>
                  <th className="px-4 py-3 text-center font-medium">
                    {localText(language, { ar: 'الحالة', en: 'Status', fr: 'Statut' })}
                  </th>
                  <th className="px-4 py-3 text-center font-medium">
                    {localText(language, { ar: 'إجراءات', en: 'Actions', fr: 'Actions' })}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows === undefined ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-400 animate-pulse">
                      {t.dashboard.loading}
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                      {localText(language, { ar: 'لا توجد ولايات تطابق الفلتر', en: 'No wilayas match the filter', fr: 'Aucune wilaya ne correspond au filtre' })}
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr
                      key={row.wilayaCode}
                      className={`border-b border-slate-100 last:border-0 ${row.isEnabled ? '' : 'bg-slate-50/60 opacity-60'}`}
                    >
                      <td className="px-4 py-2.5">
                        <span className="text-slate-400 text-xs me-2" dir="ltr">{row.wilayaCode}</span>
                        <span className="font-medium text-slate-900">
                          {language === 'ar' ? row.nameAr : row.name}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <PriceCell
                          value={row.homePrice}
                          bulkMode={bulkMode}
                          draft={drafts[row.wilayaCode]?.home ?? ''}
                          invalid={invalidCells.has(`${row.wilayaCode}:home`)}
                          onDraftChange={(v) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [row.wilayaCode]: { home: v, office: prev[row.wilayaCode]?.office ?? '' },
                            }))
                          }
                          onCommit={(raw) => commitInlinePrice(row, 'homePrice', raw)}
                          currency={dz}
                        />
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <PriceCell
                          value={row.officePrice}
                          bulkMode={bulkMode}
                          draft={drafts[row.wilayaCode]?.office ?? ''}
                          invalid={invalidCells.has(`${row.wilayaCode}:office`)}
                          onDraftChange={(v) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [row.wilayaCode]: { home: prev[row.wilayaCode]?.home ?? '', office: v },
                            }))
                          }
                          onCommit={(raw) => commitInlinePrice(row, 'officePrice', raw)}
                          currency={dz}
                        />
                      </td>
                      <td className="px-4 py-2.5 text-center text-slate-600">{row.orderCount}</td>
                      <td className="px-4 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => void saveRow(row, { isEnabled: !row.isEnabled })}
                          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                            row.isEnabled
                              ? 'bg-[#22B14C]/10 text-[#22B14C] hover:bg-[#22B14C]/20'
                              : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                          }`}
                        >
                          {row.isEnabled
                            ? localText(language, { ar: 'مفعّلة', en: 'Enabled', fr: 'Activée' })
                            : localText(language, { ar: 'معطّلة', en: 'Disabled', fr: 'Désactivée' })}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Link
                          href="/dashboard/settings"
                          className="text-xs text-[#0054A6] hover:underline"
                        >
                          {localText(language, { ar: 'إدارة مكاتب التوصيل', en: 'Manage delivery offices', fr: 'Gérer les bureaux' })}
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          {localText(language, {
            ar: 'الولايات بدون سعر محدد تستعمل تسعيرة شركة التوصيل المرتبطة تلقائياً. الولايات المعطّلة لا تقبل طلبات جديدة.',
            en: 'Wilayas without a set price automatically use your connected carrier\'s rates. Disabled wilayas don\'t accept new orders.',
            fr: 'Les wilayas sans prix défini utilisent automatiquement les tarifs de votre transporteur. Les wilayas désactivées n\'acceptent pas de nouvelles commandes.',
          })}
        </p>
      </div>
      <ToastViewport toasts={toasts} />
    </DashboardLayout>
  )
}
