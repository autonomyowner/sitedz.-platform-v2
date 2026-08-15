"use client";

import { HERO_BANNER_AR, HERO_BANNER_CTA_AR, SIGNUP_CTA_URL } from "../_lib/darijaCopy";

export function LeadGenBanner() {
  return (
    <div className="bg-gradient-to-r from-[#0054A6] to-[#00AEEF] text-white">
      <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right" dir="rtl">
        <p className="text-sm sm:text-base font-medium leading-snug">
          {HERO_BANNER_AR}
        </p>
        <a
          href={SIGNUP_CTA_URL}
          className="shrink-0 inline-flex items-center justify-center bg-[#F7941D] hover:bg-[#D35400] active:bg-[#B8864C] text-white font-bold px-5 py-2.5 rounded-xl transition-all whitespace-nowrap"
        >
          {HERO_BANNER_CTA_AR}
        </a>
      </div>
    </div>
  );
}
