"use client";

import type { CalcInputs, DeliveryPaidBy } from "../_lib/calc";
import { LABELS, HINTS } from "../_lib/darijaCopy";

interface Props {
  inputs: CalcInputs;
  onChange: (patch: Partial<CalcInputs>) => void;
}

function NumberField({
  label,
  hint,
  value,
  suffix,
  min = 0,
  max,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  suffix: string;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-slate-800 mb-1">{label}</span>
      <div className="relative">
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 ps-14 text-slate-900 font-semibold focus:border-[#0054A6] focus:ring-2 focus:ring-[#0054A6]/20 outline-none"
        />
        <span className="absolute inset-y-0 start-0 flex items-center px-3 text-xs text-slate-500 border-e border-slate-200">
          {suffix}
        </span>
      </div>
      {hint && <span className="block text-xs text-slate-500 mt-1 leading-snug">{hint}</span>}
    </label>
  );
}

export function InputsPanel({ inputs, onChange }: Props) {
  return (
    <div className="space-y-4" dir="rtl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <NumberField label={LABELS.cost} value={inputs.cost} suffix="دج" onChange={(v) => onChange({ cost: v })} />
        <NumberField label={LABELS.price} value={inputs.price} suffix="دج" onChange={(v) => onChange({ price: v })} />
      </div>

      {/* Delivery fee + who pays */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <NumberField
          label={LABELS.deliveryFee}
          value={inputs.deliveryFee}
          suffix="دج"
          onChange={(v) => onChange({ deliveryFee: v })}
        />
        <div>
          <span className="block text-sm font-semibold text-slate-800 mb-1">{LABELS.deliveryPaidBy}</span>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                ["customer", LABELS.paidByCustomer],
                ["seller", LABELS.paidBySeller],
              ] as [DeliveryPaidBy, string][]
            ).map(([key, txt]) => (
              <button
                key={key}
                type="button"
                onClick={() => onChange({ deliveryPaidBy: key })}
                className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                  inputs.deliveryPaidBy === key ? "bg-white text-[#0054A6] shadow-sm" : "text-slate-500"
                }`}
              >
                {txt}
              </button>
            ))}
          </div>
        </div>
      </div>

      <NumberField
        label={LABELS.returnFee}
        hint={HINTS.returnFee}
        value={inputs.returnFee}
        suffix="دج"
        onChange={(v) => onChange({ returnFee: v })}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <NumberField
          label={LABELS.confirmFee}
          hint={HINTS.confirmFee}
          value={inputs.confirmFee}
          suffix="دج"
          onChange={(v) => onChange({ confirmFee: v })}
        />
        <NumberField
          label={LABELS.packFee}
          hint={HINTS.packFee}
          value={inputs.packFee}
          suffix="دج"
          onChange={(v) => onChange({ packFee: v })}
        />
      </div>
      <NumberField
        label={LABELS.adCostPerLead}
        hint={HINTS.adCostPerLead}
        value={inputs.adCostPerLead}
        suffix="دج"
        onChange={(v) => onChange({ adCostPerLead: v })}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <NumberField
          label={LABELS.confirmRate}
          hint={HINTS.confirmRate}
          value={inputs.confirmRate}
          suffix="%"
          min={1}
          max={100}
          onChange={(v) => onChange({ confirmRate: v })}
        />
        <NumberField
          label={LABELS.returnRate}
          hint={HINTS.returnRate}
          value={inputs.returnRate}
          suffix="%"
          min={0}
          max={99}
          onChange={(v) => onChange({ returnRate: v })}
        />
      </div>
    </div>
  );
}
