'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useLanguage } from '@/lib/LanguageContext'
import { useCurrentSeller } from '@/hooks/useCurrentSeller'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import Badge from '@/components/ui/Badge'
import { riskBand } from '@/lib/risk-score'
import { DEFAULT_CONFIRMATION_TEMPLATE, fillTemplate, buildWhatsAppUrl } from '@/lib/confirmation-template'

type Tab = 'unconfirmed' | 'callbacks' | 'confirmed' | 'cancelled' | 'blocked'

export default function ConfirmationsPage() {
  const router = useRouter()
  const { t } = useLanguage()
  const { seller, isLoading, isAuthenticated } = useCurrentSeller()
  const [tab, setTab] = useState<Tab>('unconfirmed')
  const orders = useQuery(api.confirmations.getConfirmationQueue, { tab })
  const stats = useQuery(api.confirmations.getConfirmationStats)
  const blacklist = useQuery(api.confirmations.getBlacklist)
  const storefront = useQuery(api.storefronts.getMyStorefront)

  const recordConfirmation = useMutation(api.confirmations.recordConfirmation)
  const recordNoAnswer = useMutation(api.confirmations.recordNoAnswer)
  const recordCustomerCancelled = useMutation(api.confirmations.recordCustomerCancelled)
  const blacklistFromOrder = useMutation(api.confirmations.blacklistFromOrder)
  const removeFromBlacklist = useMutation(api.confirmations.removeFromBlacklist)
  const unblockOrder = useMutation(api.confirmations.unblockOrder)
  const updateSettings = useMutation(api.confirmations.updateConfirmationSettings)

  const [busy, setBusy] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [template, setTemplate] = useState('')
  const [enabled, setEnabled] = useState(true)
  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => {
    if (seller) {
      setEnabled(seller.confirmationSettings?.enabled !== false)
      setTemplate(seller.confirmationSettings?.whatsappTemplate || DEFAULT_CONFIRMATION_TEMPLATE)
    }
  }, [seller])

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

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key)
    try { await fn() } catch (e) { console.error(e) } finally { setBusy(null) }
  }

  const waUrl = (o: NonNullable<typeof orders>[number]) => {
    if (!o.customerPhone) return null
    const msg = fillTemplate(template || DEFAULT_CONFIRMATION_TEMPLATE, {
      name: o.customerName,
      boutique: storefront?.boutiqueName || 'SiteDZ',
      product: o.productName,
      amount: String(o.amount),
      wilaya: o.wilaya,
    })
    try { return buildWhatsAppUrl(o.customerPhone, msg) } catch { return null }
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'unconfirmed', label: t.confirmations.tabToConfirm },
    { key: 'callbacks', label: t.confirmations.tabCallbacks },
    { key: 'confirmed', label: t.confirmations.tabConfirmed },
    { key: 'cancelled', label: t.confirmations.tabCancelled },
    { key: 'blocked', label: t.confirmations.tabBlocked },
  ]

  return (
    <DashboardLayout seller={seller} title={t.confirmations.title} subtitle={t.confirmations.subtitle}>
      <div className="space-y-6">
        <div className="flex justify-end">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="px-4 py-2 text-sm rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
          >
            ⚙️ {t.confirmations.settingsTitle}
          </button>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-sm text-slate-500">{t.confirmations.confirmationRate}</div>
            <div className="text-2xl font-bold text-[#0054A6]">
              {stats?.confirmationRate != null ? `${stats.confirmationRate}%` : '—'}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-sm text-slate-500">{t.confirmations.pendingCount}</div>
            <div className="text-2xl font-bold text-[#F7941D]">{stats?.pending ?? '—'}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-sm text-slate-500">{t.confirmations.blockedThisMonth}</div>
            <div className="text-2xl font-bold text-red-600">{stats?.blockedThisMonth ?? '—'}</div>
          </div>
        </div>

        {/* Settings card */}
        {showSettings && (
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="w-4 h-4" />
              <span className="text-sm text-slate-700">{t.confirmations.enableWorkflow}</span>
            </label>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t.confirmations.templateLabel}</label>
              <textarea
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                rows={4}
                dir="rtl"
                className="w-full rounded-lg border border-slate-200 p-3 text-sm"
              />
              <p className="text-xs text-slate-400 mt-1" dir="ltr">{t.confirmations.templateHint}</p>
            </div>
            <button
              onClick={() =>
                run('settings', async () => {
                  await updateSettings({ enabled, whatsappTemplate: template === DEFAULT_CONFIRMATION_TEMPLATE ? undefined : template })
                  setSavedFlash(true)
                  setTimeout(() => setSavedFlash(false), 2000)
                })
              }
              disabled={busy === 'settings'}
              className="px-4 py-2 text-sm rounded-lg bg-[#0054A6] text-white hover:opacity-90 disabled:opacity-50"
            >
              {savedFlash ? t.confirmations.saved : t.confirmations.save}
            </button>

            {/* Blacklist management */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-sm font-semibold text-slate-700 mb-2">{t.confirmations.blacklistTitle}</h3>
              {!blacklist || blacklist.length === 0 ? (
                <p className="text-sm text-slate-400">{t.confirmations.blacklistEmpty}</p>
              ) : (
                <ul className="space-y-2">
                  {blacklist.map((b) => (
                    <li key={b._id} className="flex items-center justify-between text-sm bg-slate-50 rounded-lg px-3 py-2">
                      <span dir="ltr" className="font-mono">{b.phone}</span>
                      <button
                        onClick={() => run(b._id, () => removeFromBlacklist({ blacklistId: b._id }))}
                        disabled={busy === b._id}
                        className="text-red-600 hover:underline disabled:opacity-50"
                      >
                        {t.confirmations.remove}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-sm rounded-full whitespace-nowrap border ${
                tab === key ? 'bg-[#0054A6] text-white border-[#0054A6]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Queue */}
        {!orders || orders.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
            {t.confirmations.empty}
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => {
              const band = riskBand(o.riskScore || 0)
              const wa = waUrl(o)
              const callbackDue = o.confirmationStatus === 'callback' && (o.callbackAt || 0) <= Date.now()
              return (
                <div key={o._id} className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-900">{o.customerName}</span>
                        <span dir="ltr" className="text-sm font-mono text-slate-500">{o.customerPhone}</span>
                        {band === 'high' && <Badge variant="error">{t.confirmations.riskHigh}</Badge>}
                        {band === 'medium' && <Badge variant="warning">{t.confirmations.riskMedium}</Badge>}
                        {callbackDue && <Badge variant="warning">{t.confirmations.callbackDue}</Badge>}
                      </div>
                      <div className="text-sm text-slate-500 mt-1">
                        {o.productName} × {o.quantity} — {o.amount.toLocaleString()} DZD — {o.wilaya}
                        {(o.confirmationAttempts || 0) > 0 && (
                          <span className="ms-2 text-slate-400">({o.confirmationAttempts} {t.confirmations.attempts})</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {(tab === 'unconfirmed' || tab === 'callbacks') && (
                        <>
                          {wa && (
                            <a href={wa} target="_blank" rel="noopener noreferrer"
                               className="px-3 py-1.5 text-sm rounded-lg bg-[#22B14C] text-white hover:opacity-90">
                              💬 {t.confirmations.whatsapp}
                            </a>
                          )}
                          {o.customerPhone && (
                            <a href={`tel:${o.customerPhone}`}
                               className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 hover:bg-slate-50">
                              📞 {t.confirmations.call}
                            </a>
                          )}
                          <button onClick={() => run(o._id + 'c', () => recordConfirmation({ orderId: o._id }))}
                                  disabled={busy === o._id + 'c'}
                                  className="px-3 py-1.5 text-sm rounded-lg bg-[#0054A6] text-white hover:opacity-90 disabled:opacity-50">
                            {t.confirmations.confirm}
                          </button>
                          <button onClick={() => run(o._id + 'n', () => recordNoAnswer({ orderId: o._id }))}
                                  disabled={busy === o._id + 'n'}
                                  className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50">
                            {t.confirmations.noAnswer}
                          </button>
                          <button onClick={() => run(o._id + 'x', () => recordCustomerCancelled({ orderId: o._id }))}
                                  disabled={busy === o._id + 'x'}
                                  className="px-3 py-1.5 text-sm rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50">
                            {t.confirmations.customerCancelled}
                          </button>
                          <button onClick={() => run(o._id + 'b', () => blacklistFromOrder({ orderId: o._id }))}
                                  disabled={busy === o._id + 'b'}
                                  className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                            {t.confirmations.addBlacklist}
                          </button>
                        </>
                      )}
                      {tab === 'blocked' && (
                        <button onClick={() => run(o._id + 'u', () => unblockOrder({ orderId: o._id }))}
                                disabled={busy === o._id + 'u'}
                                className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50">
                          {t.confirmations.unblock}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
