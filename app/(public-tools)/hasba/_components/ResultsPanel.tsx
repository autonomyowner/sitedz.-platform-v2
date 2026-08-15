"use client";

import { useState } from "react";
import type { CalcInputs, CalcResult } from "../_lib/calc";
import { recommendPrice, monthlyProfit } from "../_lib/calc";
import { RESULTS, LABELS, THIN_MARGIN_NUDGE_AR, THIN_MARGIN_CTA_AR, SIGNUP_CTA_URL } from "../_lib/darijaCopy";
import { MoneyFlowBar } from "./MoneyFlowBar";

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

export function ResultsPanel({ inputs, result }: { inputs: CalcInputs; result: CalcResult }) {
  const [targetProfit, setTargetProfit] = useState(1000);
  const [ordersPerDay, setOrdersPerDay] = useState(5);

  const recommended = recommendPrice(inputs, targetProfit);
  const monthly = monthlyProfit(result.profitPerDelivered, ordersPerDay);
  const profitable = result.profitPerDelivered > 0;
  const thin = result.margin < 15;

  return (
    <div className="space-y-5" dir="rtl">
      {/* Headline */}
      <div
        className={`rounded-2xl p-5 text-center ${
          profitable ? "bg-green-50 ring-1 ring-green-200" : "bg-red-50 ring-1 ring-red-200"
        }`}
      >
        <p className="text-sm font-semibold text-slate-600 mb-1">{RESULTS.headline}</p>
        <p className={`text-4xl font-extrabold ${profitable ? "text-[#22B14C]" : "text-red-600"}`}>
          {fmt(result.profitPerDelivered)} <span className="text-2xl">دج</span>
        </p>
        <p className="text-sm text-slate-600 mt-1">
          {RESULTS.margin}: <span className="font-bold">{result.margin.toFixed(0)}%</span>
        </p>
      </div>

      {/* Recommended price + target slider */}
      <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-5">
        <p className="text-sm text-slate-600">{RESULTS.recommendedHint}</p>
        <p className="text-3xl font-extrabold text-[#0054A6] my-1">
          {fmt(recommended)} <span className="text-xl">دج</span>
        </p>
        <div className="mt-3">
          <div className="flex justify-between text-sm mb-1">
            <span className="font-semibold text-slate-700">{RESULTS.targetProfit}</span>
            <span className="font-bold text-slate-900">{fmt(targetProfit)} دج</span>
          </div>
          <input
            type="range"
            min={500}
            max={5000}
            step={100}
            value={targetProfit}
            onChange={(e) => setTargetProfit(parseInt(e.target.value, 10))}
            className="w-full accent-[#F7941D]"
          />
        </div>
      </div>

      {/* Break-even + monthly */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white ring-1 ring-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-600">{RESULTS.breakEven}</p>
          <p className="text-2xl font-extrabold text-slate-900 my-0.5">{fmt(result.breakEvenPrice)} دج</p>
          <p className="text-xs text-slate-500">{RESULTS.breakEvenHint}</p>
        </div>
        <div className="rounded-2xl bg-white ring-1 ring-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-600">{RESULTS.monthly}</p>
          <p className={`text-2xl font-extrabold my-0.5 ${monthly >= 0 ? "text-[#22B14C]" : "text-red-600"}`}>
            {fmt(monthly)} دج
          </p>
          <label className="flex items-center gap-2 text-xs text-slate-500">
            <span>{LABELS.ordersPerDay}:</span>
            <input
              type="number"
              min={0}
              value={ordersPerDay}
              onChange={(e) => setOrdersPerDay(parseFloat(e.target.value) || 0)}
              className="w-16 rounded-md border border-slate-300 px-2 py-1 text-slate-900 font-semibold"
            />
          </label>
        </div>
      </div>

      {/* Money flow */}
      <div className="rounded-2xl bg-white ring-1 ring-slate-200 p-5">
        <MoneyFlowBar breakdown={result.breakdown} />
      </div>

      {/* Contextual nudge */}
      {thin && (
        <div className="rounded-2xl bg-gradient-to-br from-[#0054A6] to-[#003d7a] text-white p-5">
          <p className="text-sm leading-relaxed mb-3">{THIN_MARGIN_NUDGE_AR}</p>
          <a
            href={SIGNUP_CTA_URL}
            className="inline-flex items-center justify-center bg-[#F7941D] hover:bg-[#D35400] text-white font-bold px-5 py-2.5 rounded-xl text-sm"
          >
            {THIN_MARGIN_CTA_AR}
          </a>
        </div>
      )}
    </div>
  );
}
