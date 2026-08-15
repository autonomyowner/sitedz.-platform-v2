"use client";

import {
  POST_GEN_HEADLINE_AR,
  POST_GEN_BODY_AR,
  POST_GEN_CTA_AR,
  SIGNUP_CTA_URL,
} from "../_lib/darijaCopy";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function PostGenerationCTA({ open, onClose }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8 relative"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 left-3 w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
        >
          ×
        </button>

        <div className="text-center mb-5">
          <div className="text-5xl mb-3">✓</div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            {POST_GEN_HEADLINE_AR}
          </h3>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            {POST_GEN_BODY_AR}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <a
            href={SIGNUP_CTA_URL}
            className="inline-flex items-center justify-center bg-[#F7941D] hover:bg-[#D35400] text-white font-bold px-6 py-3 rounded-xl transition-all text-base"
          >
            {POST_GEN_CTA_AR}
          </a>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700 text-sm py-2"
          >
            لا، نكمل بالتوليد اليدوي
          </button>
        </div>
      </div>
    </div>
  );
}
