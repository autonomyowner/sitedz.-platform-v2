"use client";

import { useState, useEffect, useMemo } from "react";
import { wilayas } from "@/lib/wilayas";
import Input from "@/components/ui/Input";
import type { LabelData, DeliveryType } from "../_lib/labelData";
import { generateReference } from "../_lib/referenceGen";

interface Props {
  value: LabelData;
  onChange: (next: LabelData) => void;
}

const PHONE_RE = /^0\d{9}$/;

export function SingleLabelForm({ value, onChange }: Props) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Auto-fill reference on mount if blank
  useEffect(() => {
    if (!value.reference) {
      onChange({ ...value, reference: generateReference() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = <K extends keyof LabelData>(key: K, v: LabelData[K]) =>
    onChange({ ...value, [key]: v });

  const errors = useMemo(() => {
    const e: Record<string, string | undefined> = {};
    if (touched.senderName && !value.senderName.trim()) e.senderName = "اسم المرسل مطلوب";
    if (touched.senderPhone && !PHONE_RE.test(value.senderPhone)) e.senderPhone = "رقم 10 أرقام يبدأ بـ 0";
    if (touched.senderWilaya && !value.senderWilaya) e.senderWilaya = "ولاية المرسل مطلوبة";
    if (touched.receiverName && !value.receiverName.trim()) e.receiverName = "اسم المستلم مطلوب";
    if (touched.receiverPhone && !PHONE_RE.test(value.receiverPhone)) e.receiverPhone = "رقم 10 أرقام يبدأ بـ 0";
    if (touched.receiverAddress && !value.receiverAddress.trim()) e.receiverAddress = "العنوان مطلوب";
    if (touched.receiverCommune && !value.receiverCommune.trim()) e.receiverCommune = "البلدية مطلوبة";
    if (touched.receiverWilaya && !value.receiverWilaya) e.receiverWilaya = "ولاية المستلم مطلوبة";
    if (touched.productName && !value.productName.trim()) e.productName = "اسم المنتج مطلوب";
    if (touched.codAmount && (!value.codAmount || value.codAmount <= 0)) e.codAmount = "مبلغ الدفع مطلوب";
    return e;
  }, [value, touched]);

  return (
    <div className="space-y-8">
      {/* Sender */}
      <section>
        <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0054A6] text-white text-sm font-bold">1</span>
          المرسل · Expéditeur
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="الاسم · Nom"
            value={value.senderName}
            onChange={(e) => update("senderName", e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, senderName: true }))}
            placeholder="Boutique SiteDZ"
            error={errors.senderName}
          />
          <Input
            label="الهاتف · Téléphone"
            value={value.senderPhone}
            onChange={(e) => update("senderPhone", e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, senderPhone: true }))}
            placeholder="0555000000"
            inputMode="tel"
            error={errors.senderPhone}
          />
          <div className="sm:col-span-2">
            <WilayaSelect
              label="الولاية · Wilaya"
              value={value.senderWilaya}
              onChange={(v) => update("senderWilaya", v)}
              onBlur={() => setTouched((t) => ({ ...t, senderWilaya: true }))}
              error={errors.senderWilaya}
            />
          </div>
        </div>
      </section>

      {/* Receiver */}
      <section>
        <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0054A6] text-white text-sm font-bold">2</span>
          المستلم · Destinataire
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="الاسم · Nom"
            value={value.receiverName}
            onChange={(e) => update("receiverName", e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, receiverName: true }))}
            placeholder="Ahmed Boudjedra"
            error={errors.receiverName}
          />
          <Input
            label="الهاتف · Téléphone"
            value={value.receiverPhone}
            onChange={(e) => update("receiverPhone", e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, receiverPhone: true }))}
            placeholder="0666111222"
            inputMode="tel"
            error={errors.receiverPhone}
          />
          <div className="sm:col-span-2">
            <Input
              label="العنوان · Adresse"
              value={value.receiverAddress}
              onChange={(e) => update("receiverAddress", e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, receiverAddress: true }))}
              placeholder="Cité 1000 Logements, Bt 5, Apt 3"
              error={errors.receiverAddress}
            />
          </div>
          <Input
            label="البلدية · Commune"
            value={value.receiverCommune}
            onChange={(e) => update("receiverCommune", e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, receiverCommune: true }))}
            placeholder="Oran"
            error={errors.receiverCommune}
          />
          <WilayaSelect
            label="الولاية · Wilaya"
            value={value.receiverWilaya}
            onChange={(v) => update("receiverWilaya", v)}
            onBlur={() => setTouched((t) => ({ ...t, receiverWilaya: true }))}
            error={errors.receiverWilaya}
          />
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-900 mb-2">
              نوع التوصيل · Type de livraison
            </label>
            <div className="flex gap-3">
              {(["domicile", "stopdesk"] as DeliveryType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => update("deliveryType", t)}
                  className={`flex-1 px-4 py-3 rounded-xl border-2 font-semibold transition-all ${
                    value.deliveryType === t
                      ? "border-[#0054A6] bg-[#0054A6] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {t === "domicile" ? "للمنزل · Domicile" : "للمكتب · Stop-desk"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Order */}
      <section>
        <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0054A6] text-white text-sm font-bold">3</span>
          الطلبية · Commande
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Input
              label="رقم المرجع · Référence (auto)"
              value={value.reference}
              onChange={(e) => update("reference", e.target.value)}
              placeholder="MA5-20260520-A1B2C3"
            />
          </div>
          <div className="sm:col-span-2">
            <Input
              label="اسم المنتج · Produit"
              value={value.productName}
              onChange={(e) => update("productName", e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, productName: true }))}
              placeholder="Sac à main cuir noir"
              error={errors.productName}
            />
          </div>
          <Input
            label="مبلغ COD (DZD)"
            type="number"
            value={value.codAmount || ""}
            onChange={(e) => update("codAmount", parseInt(e.target.value || "0", 10) || 0)}
            onBlur={() => setTouched((t) => ({ ...t, codAmount: true }))}
            placeholder="3500"
            min={0}
            error={errors.codAmount}
          />
          <Input
            label="الوزن (kg)"
            type="number"
            value={value.weight}
            onChange={(e) => update("weight", parseFloat(e.target.value || "1") || 1)}
            placeholder="1"
            min={0.1}
            max={30}
            step={0.1}
          />
          <div className="sm:col-span-2">
            <Input
              label="ملاحظات (اختياري) · Notes"
              value={value.notes ?? ""}
              onChange={(e) => update("notes", e.target.value)}
              placeholder="Appeler avant livraison"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function WilayaSelect({
  label,
  value,
  onChange,
  onBlur,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
}) {
  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-slate-900 mb-2">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={`w-full px-4 py-3 rounded-xl border-2 bg-white text-slate-900 transition-all hover:border-slate-300 focus:border-[#00AEEF] focus:ring-0 focus:outline-none ${
          error ? "border-red-500" : "border-slate-200"
        }`}
      >
        <option value="">— اختر · Choisir —</option>
        {wilayas.map((w) => (
          <option key={w.code} value={w.code}>
            {w.code} · {w.name} · {w.nameAr}
          </option>
        ))}
      </select>
      {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
    </div>
  );
}
