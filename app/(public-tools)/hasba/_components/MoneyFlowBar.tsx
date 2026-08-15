"use client";

import type { CalcBreakdown } from "../_lib/calc";
import { RESULTS } from "../_lib/darijaCopy";

const SEGMENTS: { key: keyof CalcBreakdown; label: string; color: string }[] = [
  { key: "product", label: RESULTS.flow.product, color: "#64748b" },
  { key: "delivery", label: RESULTS.flow.delivery, color: "#0054A6" },
  { key: "ads", label: RESULTS.flow.ads, color: "#00AEEF" },
  { key: "returns", label: RESULTS.flow.returns, color: "#ef4444" },
  { key: "confirm", label: RESULTS.flow.confirm, color: "#a855f7" },
  { key: "packaging", label: RESULTS.flow.packaging, color: "#F7941D" },
  { key: "profit", label: RESULTS.flow.profit, color: "#22B14C" },
];

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

export function MoneyFlowBar({ breakdown }: { breakdown: CalcBreakdown }) {
  // Total = selling price (segments sum to it). Negative profit is shown
  // separately so the bar stays readable.
  const positive = SEGMENTS.map((s) => ({ ...s, value: Math.max(0, breakdown[s.key]) }));
  const total = positive.reduce((a, s) => a + s.value, 0) || 1;
  const lossy = breakdown.profit < 0;

  return (
    <div dir="rtl">
      <p className="text-sm font-semibold text-slate-700 mb-2">{RESULTS.flowTitle}</p>
      <div className="flex w-full h-7 rounded-lg overflow-hidden ring-1 ring-slate-200">
        {positive.map((s) => {
          const pct = (s.value / total) * 100;
          if (pct < 0.5) return null;
          return (
            <div
              key={s.key}
              style={{ width: `${pct}%`, backgroundColor: s.color }}
              title={`${s.label}: ${fmt(s.value)} دج`}
            />
          );
        })}
      </div>
      <ul className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-sm">
        {SEGMENTS.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
            <span className="text-slate-600">{s.label}</span>
            <span className="text-slate-900 font-semibold ms-auto">{fmt(breakdown[s.key])} دج</span>
          </li>
        ))}
      </ul>
      {lossy && (
        <p className="mt-2 text-sm font-semibold text-red-600">
          راك تخسر {fmt(Math.abs(breakdown.profit))} دج في كل كوموند.
        </p>
      )}
    </div>
  );
}
