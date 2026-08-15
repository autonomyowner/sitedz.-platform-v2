'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useLanguage } from '@/lib/LanguageContext'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { ToggleSwitch } from '@/components/ui/ToggleSwitch'
import { wilayas } from '@/lib/wilayas'
import { ECOTRACK_COMPANIES } from '@/lib/delivery/types'

type ProviderType = "yalidine" | "guepex" | "zr_express" | "procolis" | "maystro" | "ecotrack" | "noest";

const PROVIDERS: { id: ProviderType; label: string; description: string }[] = [
  { id: "yalidine", label: "Yalidine", description: "API ID + Token" },
  { id: "guepex", label: "Guepex", description: "API ID + Token" },
  { id: "zr_express", label: "ZR Express", description: "Token + Key" },
  { id: "procolis", label: "Procolis", description: "Token + Key" },
  { id: "maystro", label: "Maystro", description: "Token" },
  { id: "noest", label: "Noest Express", description: "Token + GUID" },
  { id: "ecotrack", label: "Ecotrack (DHD, Anderson, Rex...)", description: "Bearer Token + URL" },
];

// Which fields each provider needs
const PROVIDER_FIELDS: Record<ProviderType, ('apiId' | 'apiKey' | 'apiToken' | 'baseUrl')[]> = {
  yalidine: ['apiId', 'apiToken'],
  guepex: ['apiId', 'apiToken'],
  zr_express: ['apiToken', 'apiKey'],
  procolis: ['apiToken', 'apiKey'],
  maystro: ['apiToken'],
  noest: ['apiId', 'apiToken'],
  ecotrack: ['apiToken', 'baseUrl'],
};

export default function DeliverySettingsSection() {
  const { t } = useLanguage()
  const settings = useQuery(api.delivery.getDeliverySettings)
  const updateSettings = useMutation(api.delivery.updateDeliverySettings)

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [formData, setFormData] = useState({
    provider: 'yalidine' as ProviderType,
    apiId: '',
    apiToken: '',
    apiKey: '',
    baseUrl: '',
    originWilayaCode: '16',
    isEnabled: false,
    defaultWeight: 1,
  })

  useEffect(() => {
    if (settings) {
      setFormData({
        provider: (settings.provider as ProviderType) || 'yalidine',
        apiId: settings.apiId || '',
        apiToken: '',  // Don't pre-fill masked token
        apiKey: settings.apiKey || '',
        baseUrl: settings.baseUrl || '',
        originWilayaCode: settings.originWilayaCode || '16',
        isEnabled: settings.isEnabled ?? false,
        defaultWeight: settings.defaultWeight ?? 1,
      })
    }
  }, [settings])

  const fields = PROVIDER_FIELDS[formData.provider];
  const providerLabel = PROVIDERS.find(p => p.id === formData.provider)?.label || formData.provider;

  const canSave = formData.apiToken && fields.every(f => {
    if (f === 'apiToken') return !!formData.apiToken;
    if (f === 'apiId') return !!formData.apiId;
    if (f === 'apiKey') return !!formData.apiKey;
    if (f === 'baseUrl') return !!formData.baseUrl;
    return true;
  });

  const handleSave = async () => {
    if (!canSave) return
    setIsSaving(true)
    try {
      await updateSettings({
        provider: formData.provider,
        apiToken: formData.apiToken,
        apiId: fields.includes('apiId') ? formData.apiId : undefined,
        apiKey: fields.includes('apiKey') ? formData.apiKey : undefined,
        baseUrl: fields.includes('baseUrl') ? formData.baseUrl : undefined,
        originWilayaCode: formData.originWilayaCode,
        isEnabled: formData.isEnabled,
        defaultWeight: formData.defaultWeight,
      })
      setIsEditing(false)
      setTestResult(null)
    } catch (error) {
      console.error('Failed to save delivery settings:', error)
      // Surface the reason (e.g. an invalid Ecotrack URL) — otherwise the Save
      // button just appears to do nothing.
      const data = (error as { data?: unknown })?.data
      const message =
        typeof data === 'string'
          ? data
          : error instanceof Error
            ? error.message
            : t.dashboard.connectionFailed
      setTestResult({ type: 'error', text: message })
    }
    setIsSaving(false)
  }

  const handleTest = async () => {
    if (!canSave) return
    setIsTesting(true)
    setTestResult(null)
    try {
      const res = await fetch('/api/delivery/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: formData.provider,
          apiId: formData.apiId,
          apiToken: formData.apiToken,
          apiKey: formData.apiKey,
          baseUrl: formData.baseUrl,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setTestResult({ type: 'success', text: t.dashboard.connectionSuccess })
      } else {
        setTestResult({ type: 'error', text: t.dashboard.connectionFailed })
      }
    } catch {
      setTestResult({ type: 'error', text: t.dashboard.connectionFailed })
    }
    setIsTesting(false)
  }

  const handleEdit = () => {
    if (settings) {
      setFormData({
        provider: (settings.provider as ProviderType) || 'yalidine',
        apiId: settings.apiId || '',
        apiToken: '',  // User must re-enter token
        apiKey: settings.apiKey || '',
        baseUrl: settings.baseUrl || '',
        originWilayaCode: settings.originWilayaCode || '16',
        isEnabled: settings.isEnabled ?? false,
        defaultWeight: settings.defaultWeight ?? 1,
      })
    }
    setIsEditing(true)
    setTestResult(null)
  }

  return (
    <Card className="p-4 lg:p-6">
      <div className="flex items-center justify-between mb-4 lg:mb-6">
        <h2 className="text-base lg:text-lg font-bold text-[#0054A6]" style={{ fontFamily: 'var(--font-outfit)' }}>
          {t.dashboard.deliverySettings}
        </h2>
        {!isEditing && settings && (
          <Button variant="ghost" size="sm" onClick={handleEdit}>
            {t.dashboard.edit}
          </Button>
        )}
      </div>

      {!settings && !isEditing ? (
        <div className="text-center py-6">
          <p className="text-sm text-slate-500 mb-4">
            {t.dashboard.deliveryProvider}
          </p>
          <Button variant="primary" size="sm" onClick={() => setIsEditing(true)}>
            {t.dashboard.deliverySettings}
          </Button>
        </div>
      ) : isEditing ? (
        <div className="space-y-4">
          {/* Provider Selector */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {t.dashboard.deliveryProvider}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, provider: p.id, apiId: '', apiToken: '', apiKey: '', baseUrl: '' })}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${
                    formData.provider === p.id
                      ? 'border-[#0054A6] bg-[#0054A6]/5'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className={`text-sm font-semibold ${formData.provider === p.id ? 'text-[#0054A6]' : 'text-slate-700'}`}>
                    {p.label}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{p.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic credential fields based on provider */}
          {fields.includes('baseUrl') && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t.dashboard.ecotrackUrl}
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {ECOTRACK_COMPANIES.map((c) => (
                  <button
                    key={c.url}
                    type="button"
                    onClick={() => setFormData({ ...formData, baseUrl: c.url })}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      formData.baseUrl === c.url
                        ? 'border-[#0054A6] bg-[#0054A6]/5 text-[#0054A6]'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <Input
                id="delivery-base-url"
                value={formData.baseUrl}
                onChange={(e) => setFormData({ ...formData, baseUrl: e.target.value })}
                placeholder="https://company.ecotrack.dz"
              />
              <p className="text-xs text-slate-400 mt-1">{t.dashboard.ecotrackUrlHint}</p>
            </div>
          )}

          {fields.includes('apiId') && (
            <Input
              id="delivery-api-id"
              label={formData.provider === 'noest' ? t.dashboard.noestGuid : t.dashboard.yalidineApiId}
              value={formData.apiId}
              onChange={(e) => setFormData({ ...formData, apiId: e.target.value })}
              placeholder={formData.provider === 'noest' ? 'GUID...' : 'ID-XXXXX...'}
            />
          )}

          <Input
            id="delivery-api-token"
            type="password"
            label={t.dashboard.apiToken}
            value={formData.apiToken}
            onChange={(e) => setFormData({ ...formData, apiToken: e.target.value })}
            placeholder="Token..."
          />

          {fields.includes('apiKey') && (
            <Input
              id="delivery-api-key"
              type="password"
              label={t.dashboard.apiKey}
              value={formData.apiKey}
              onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
              placeholder="Key..."
            />
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t.dashboard.originWilaya}
            </label>
            <select
              value={formData.originWilayaCode}
              onChange={(e) => setFormData({ ...formData, originWilayaCode: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/20 text-sm"
            >
              {wilayas.filter(w => parseInt(w.code) <= 58).map((w) => (
                <option key={w.code} value={w.code}>
                  {w.code} - {w.name}
                </option>
              ))}
            </select>
          </div>

          <Input
            id="delivery-weight"
            type="number"
            label={t.dashboard.defaultWeight}
            value={String(formData.defaultWeight)}
            onChange={(e) => setFormData({ ...formData, defaultWeight: parseFloat(e.target.value) || 1 })}
            placeholder="1"
          />

          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
            <span className="text-sm font-medium text-slate-700">{t.dashboard.enableDelivery}</span>
            <ToggleSwitch
              checked={formData.isEnabled}
              onChange={() => setFormData({ ...formData, isEnabled: !formData.isEnabled })}
              ariaLabel={t.dashboard.enableDelivery}
            />
          </div>

          {testResult && (
            <div className={`p-3 rounded-xl text-sm ${
              testResult.type === 'success'
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}>
              {testResult.text}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="ghost" size="sm" onClick={() => { setIsEditing(false); setTestResult(null) }}>
              {t.dashboard.cancel}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleTest}
              disabled={isTesting || !canSave}
            >
              {isTesting ? '...' : t.dashboard.testConnection}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={isSaving || !canSave}
            >
              {isSaving ? t.dashboard.saving : t.dashboard.saveChanges}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
            <div>
              <p className="text-sm font-medium text-slate-700">{t.dashboard.deliveryProvider}</p>
              <p className="text-xs text-slate-500">{providerLabel}</p>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
              settings?.isEnabled ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
            }`}>
              {settings?.isEnabled ? t.dashboard.enabled : t.dashboard.disabled}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {settings?.apiId && (
              <div className="p-3 bg-slate-50 rounded-xl">
                <p className="text-xs text-slate-500">
                  {settings?.provider === 'noest' ? t.dashboard.noestGuid : t.dashboard.yalidineApiId}
                </p>
                <p className="text-sm font-medium text-slate-700 truncate">{settings.apiId}</p>
              </div>
            )}
            {settings?.baseUrl && (
              <div className="p-3 bg-slate-50 rounded-xl">
                <p className="text-xs text-slate-500">{t.dashboard.ecotrackUrl}</p>
                <p className="text-sm font-medium text-slate-700 truncate" dir="ltr">{settings.baseUrl}</p>
              </div>
            )}
            <div className="p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-500">{t.dashboard.apiToken}</p>
              <p className="text-sm font-medium text-slate-700">{settings?.apiToken}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-500">{t.dashboard.originWilaya}</p>
              <p className="text-sm font-medium text-slate-700">
                {wilayas.find(w => w.code === settings?.originWilayaCode)?.name || settings?.originWilayaCode}
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-500">{t.dashboard.defaultWeight}</p>
              <p className="text-sm font-medium text-slate-700">{settings?.defaultWeight ?? 1} kg</p>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
