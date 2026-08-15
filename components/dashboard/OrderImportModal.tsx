'use client'

import { useMemo, useRef, useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { useLanguage } from '@/lib/LanguageContext'
import {
  IMPORT_FIELDS,
  type ImportField,
  type ParsedRow,
  autoDetectMapping,
  importFieldLabel,
  isRowValid,
  mapRow,
  parseCsv,
} from '@/lib/orders-csv'

const CHUNK = 200 // rows per bulkCreateOrders call (server cap is 500)

type Step = 'upload' | 'map' | 'importing' | 'done'

export default function OrderImportModal({ onClose }: { onClose: () => void }) {
  const { language } = useLanguage()
  const products = useQuery(api.products.getProducts)
  const bulkCreate = useMutation(api.orders.bulkCreateOrders)
  const fileRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<Step>('upload')
  const [fileName, setFileName] = useState('')
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [mapping, setMapping] = useState<Record<ImportField, string>>(
    {} as Record<ImportField, string>
  )
  const [productId, setProductId] = useState<string>('')
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<{ created: number; skipped: number } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const tr = (ar: string, en: string, fr: string) =>
    language === 'ar' ? ar : language === 'fr' ? fr : en

  const validRows = useMemo(
    () => (mapping.customerName ? rows.filter((r) => isRowValid(r, mapping)) : []),
    [rows, mapping]
  )

  const handleFile = (file: File) => {
    setError(null)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const { headers: h, rows: r } = parseCsv(String(reader.result))
        if (h.length === 0 || r.length === 0) {
          setError(tr('الملف فارغ أو غير صالح', 'File is empty or invalid', 'Fichier vide ou invalide'))
          return
        }
        setHeaders(h)
        setRows(r)
        setMapping(autoDetectMapping(h))
        setStep('map')
      } catch {
        setError(tr('تعذّر قراءة الملف', 'Could not read the file', 'Lecture du fichier impossible'))
      }
    }
    reader.readAsText(file, 'utf-8')
  }

  const requiredMapped = IMPORT_FIELDS.filter((f) => f.required).every((f) => mapping[f.key])
  const canImport = !!productId && requiredMapped && validRows.length > 0

  const handleImport = async () => {
    if (!canImport) return
    setStep('importing')
    setError(null)
    const mapped = validRows.map((r) => mapRow(r, mapping))
    let created = 0
    let skipped = 0
    try {
      for (let i = 0; i < mapped.length; i += CHUNK) {
        const batch = mapped.slice(i, i + CHUNK)
        const res = await bulkCreate({
          productId: productId as Id<'products'>,
          rows: batch,
        })
        created += res.created
        skipped += res.skipped
        setProgress(Math.min(i + batch.length, mapped.length))
      }
      setResult({ created, skipped })
      setStep('done')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed')
      setStep('map')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        dir={language === 'ar' ? 'rtl' : 'ltr'}
        className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 sticky top-0 bg-white rounded-t-2xl">
          <h2 className="text-lg font-bold text-slate-900">
            {tr('استيراد الطلبات', 'Import orders', 'Importer commandes')}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">
            ×
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          {/* Step 1: upload */}
          {step === 'upload' && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                {tr(
                  'حمّل ملف CSV فيه الزبائن (الاسم، الهاتف، الولاية…). الطلبات تدخل لقائمة التأكيد باش تأكدهم.',
                  'Upload a CSV of leads (name, phone, wilaya…). Orders land in the confirmation queue ready to call.',
                  'Importez un CSV de prospects (nom, téléphone, wilaya…). Les commandes arrivent dans la file de confirmation.'
                )}
              </p>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) {
                    setFileName(f.name)
                    handleFile(f)
                  }
                }}
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full border-2 border-dashed border-slate-300 rounded-xl py-10 text-slate-500 hover:border-[#0054A6] hover:text-[#0054A6] transition-colors"
              >
                {tr('اختر ملف CSV', 'Choose a CSV file', 'Choisir un fichier CSV')}
              </button>
            </div>
          )}

          {/* Step 2: map */}
          {step === 'map' && (
            <div className="space-y-4">
              <div className="text-xs text-slate-500">
                {fileName} · {rows.length}{' '}
                {tr('سطر', 'rows', 'lignes')} · {validRows.length}{' '}
                {tr('صالح', 'valid', 'valides')}
              </div>

              {/* Product picker */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {tr('المنتج (لكل الطلبات)', 'Product (for all orders)', 'Produit (toutes les commandes)')}
                  <span className="text-red-500"> *</span>
                </label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0054A6]/20"
                >
                  <option value="">
                    {tr('اختر منتج…', 'Select a product…', 'Choisir un produit…')}
                  </option>
                  {(products ?? []).map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} — {p.price.toLocaleString()} DZD
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-400 mt-1">
                  {tr(
                    'السعر يتحسب من المنتج إلا ما عيّنتش عمود السعر.',
                    'Amount defaults to the product price unless you map a price column.',
                    'Le montant = prix du produit sauf si une colonne prix est mappée.'
                  )}
                </p>
              </div>

              {/* Column mapping */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">
                  {tr('ربط الأعمدة', 'Map columns', 'Associer les colonnes')}
                </p>
                {IMPORT_FIELDS.map((f) => (
                  <div key={f.key} className="flex items-center gap-2">
                    <span className="text-sm text-slate-600 w-32 shrink-0">
                      {importFieldLabel(f.key, language)}
                      {f.required && <span className="text-red-500"> *</span>}
                    </span>
                    <select
                      value={mapping[f.key] ?? ''}
                      onChange={(e) => setMapping((m) => ({ ...m, [f.key]: e.target.value }))}
                      className="flex-1 px-2 py-1.5 rounded-lg text-sm border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0054A6]/20"
                    >
                      <option value="">
                        {tr('— تجاهل —', '— ignore —', '— ignorer —')}
                      </option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              {/* Preview */}
              {validRows.length > 0 && mapping.customerName && (
                <div className="border border-slate-200 rounded-lg overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-2 py-1.5 text-start">{importFieldLabel('customerName', language)}</th>
                        <th className="px-2 py-1.5 text-start">{importFieldLabel('customerPhone', language)}</th>
                        <th className="px-2 py-1.5 text-start">{importFieldLabel('wilaya', language)}</th>
                        <th className="px-2 py-1.5 text-start">{importFieldLabel('quantity', language)}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {validRows.slice(0, 5).map((r, i) => {
                        const m = mapRow(r, mapping)
                        return (
                          <tr key={i}>
                            <td className="px-2 py-1.5 text-slate-700">{m.customerName}</td>
                            <td className="px-2 py-1.5 text-slate-700">{m.customerPhone ?? '—'}</td>
                            <td className="px-2 py-1.5 text-slate-700">{m.wilaya}</td>
                            <td className="px-2 py-1.5 text-slate-700">{m.quantity ?? 1}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  onClick={() => setStep('upload')}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  {tr('رجوع', 'Back', 'Retour')}
                </button>
                <button
                  onClick={handleImport}
                  disabled={!canImport}
                  className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-[#0054A6] hover:bg-[#004080] disabled:opacity-40"
                >
                  {tr(
                    `استيراد ${validRows.length} طلب`,
                    `Import ${validRows.length} orders`,
                    `Importer ${validRows.length} commandes`
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: importing */}
          {step === 'importing' && (
            <div className="py-10 text-center space-y-3">
              <div className="text-slate-700 font-medium">
                {tr('جاري الاستيراد…', 'Importing…', 'Importation…')}
              </div>
              <div className="text-sm text-slate-500">
                {progress} / {validRows.length}
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-[#0054A6] h-full transition-all"
                  style={{ width: `${validRows.length ? (progress / validRows.length) * 100 : 0}%` }}
                />
              </div>
            </div>
          )}

          {/* Step 4: done */}
          {step === 'done' && result && (
            <div className="py-8 text-center space-y-4">
              <div className="text-4xl">✅</div>
              <div className="text-slate-800 font-semibold">
                {tr(
                  `تم استيراد ${result.created} طلب`,
                  `${result.created} orders imported`,
                  `${result.created} commandes importées`
                )}
              </div>
              {result.skipped > 0 && (
                <div className="text-sm text-slate-500">
                  {tr(
                    `تم تجاهل ${result.skipped} سطر (ناقص الاسم أو الولاية)`,
                    `${result.skipped} rows skipped (missing name or wilaya)`,
                    `${result.skipped} lignes ignorées (nom ou wilaya manquant)`
                  )}
                </div>
              )}
              <button
                onClick={onClose}
                className="px-6 py-2 rounded-lg text-sm font-semibold text-white bg-[#0054A6] hover:bg-[#004080]"
              >
                {tr('تم', 'Done', 'Terminé')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
