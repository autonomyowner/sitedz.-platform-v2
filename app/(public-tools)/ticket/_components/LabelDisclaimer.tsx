import { DISCLAIMER_AR, DISCLAIMER_FR, DISCLAIMER_EN } from "../_lib/darijaCopy";

export function LabelDisclaimer() {
  return (
    <div className="bg-slate-100 border-t border-slate-200 mt-12">
      <div className="max-w-4xl mx-auto px-4 py-6 text-xs text-slate-600 leading-relaxed space-y-3">
        <p dir="rtl">{DISCLAIMER_AR}</p>
        <p dir="ltr">{DISCLAIMER_FR}</p>
        <p dir="ltr">{DISCLAIMER_EN}</p>
      </div>
    </div>
  );
}
