"use client";

import { useState } from "react";
import { SingleLabelForm } from "./SingleLabelForm";
import { LabelPreview } from "./LabelPreview";
import { LabelPDFButton } from "./LabelPDFButton";
import { BulkUploader } from "./BulkUploader";
import { PostGenerationCTA } from "./PostGenerationCTA";
import type { LabelData, LabelLanguage } from "../_lib/labelData";
import { generateReference } from "../_lib/referenceGen";

type Tab = "single" | "bulk";

const DEFAULT_DATA: LabelData = {
  senderName: "",
  senderPhone: "",
  senderWilaya: "16",
  receiverName: "",
  receiverPhone: "",
  receiverAddress: "",
  receiverCommune: "",
  receiverWilaya: "",
  deliveryType: "domicile",
  reference: "",
  productName: "",
  codAmount: 0,
  weight: 1,
  notes: "",
};

export function LabelToolTabs() {
  const [tab, setTab] = useState<Tab>("single");
  const [language, setLanguage] = useState<LabelLanguage>("fr_ar");
  const [single, setSingle] = useState<LabelData>(() => ({
    ...DEFAULT_DATA,
    reference: generateReference(),
  }));
  const [bulk, setBulk] = useState<LabelData[]>([]);
  const [showPostGen, setShowPostGen] = useState(false);

  const previewData: LabelData = {
    ...single,
    reference: single.reference || "MA5-PREVIEW",
    productName: single.productName || "اسم المنتج",
    receiverName: single.receiverName || "اسم المستلم",
    senderName: single.senderName || "اسم المرسل",
    codAmount: single.codAmount || 0,
  };

  return (
    <div className="bg-white">
      {/* Tab switcher */}
      <div className="border-b-2 border-slate-200 bg-white sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between gap-4">
          <div className="flex">
            <button
              type="button"
              onClick={() => setTab("single")}
              className={`px-5 sm:px-8 py-4 text-sm sm:text-base font-bold border-b-4 transition-all ${
                tab === "single"
                  ? "border-[#F7941D] text-[#F7941D]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              ملصق واحد
              <span className="block text-xs font-normal opacity-70">Single</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("bulk")}
              className={`px-5 sm:px-8 py-4 text-sm sm:text-base font-bold border-b-4 transition-all ${
                tab === "bulk"
                  ? "border-[#F7941D] text-[#F7941D]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              CSV (متعدد)
              <span className="block text-xs font-normal opacity-70">Bulk</span>
            </button>
          </div>

          {/* Label language picker */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 hidden sm:inline">Label:</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LabelLanguage)}
              className="text-xs sm:text-sm px-2 py-1.5 rounded-lg border-2 border-slate-200 bg-white text-slate-700 focus:border-[#00AEEF] focus:outline-none"
            >
              <option value="fr_ar">FR + AR</option>
              <option value="fr">FR</option>
              <option value="ar">AR</option>
              <option value="en">EN</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tab content */}
      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-10">
        {tab === "single" ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8">
            {/* Form */}
            <div>
              <SingleLabelForm value={single} onChange={setSingle} />
            </div>
            {/* Preview + download */}
            <div className="lg:sticky lg:top-24 lg:self-start space-y-4">
              <div className="bg-slate-50 rounded-2xl p-4 sm:p-6 border-2 border-slate-200">
                <p className="text-xs font-bold text-slate-500 mb-3 uppercase tracking-wider">معاينة · Preview</p>
                <div className="bg-white rounded-lg shadow-md mx-auto overflow-hidden" style={{ width: "min(100%, 90mm)" }}>
                  <div style={{ transform: "scale(0.85)", transformOrigin: "top left", width: "100mm" }}>
                    <LabelPreview data={previewData} language={language} />
                  </div>
                </div>
              </div>
              <LabelPDFButton
                labels={[previewData]}
                language={language}
                filename={`label-${previewData.reference}.pdf`}
                onGenerated={() => setShowPostGen(true)}
              >
                حمّل PDF · Télécharger
              </LabelPDFButton>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto">
            <BulkUploader onParsed={setBulk} parsedRows={bulk} />
            {bulk.length > 0 && (
              <div className="mt-6">
                <LabelPDFButton
                  labels={bulk}
                  language={language}
                  filename={`labels-bulk-${bulk.length}.pdf`}
                  onGenerated={() => setShowPostGen(true)}
                >
                  حمّل PDF ({bulk.length} ملصق)
                </LabelPDFButton>
              </div>
            )}
          </div>
        )}
      </div>

      <PostGenerationCTA open={showPostGen} onClose={() => setShowPostGen(false)} />
    </div>
  );
}
