"use client";

import { useState, useCallback, useRef } from "react";
import Button from "@/components/ui/Button";
import { parseCsvFile } from "../_lib/csvParse";
import { downloadCsvTemplate } from "../_lib/csvTemplate";
import { getWilayaByCode } from "@/lib/wilayas";
import type { LabelData, LabelRowError } from "../_lib/labelData";

interface Props {
  onParsed: (rows: LabelData[]) => void;
  parsedRows: LabelData[];
}

export function BulkUploader({ onParsed, parsedRows }: Props) {
  const [errors, setErrors] = useState<LabelRowError[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [filename, setFilename] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setErrors([{ rowIndex: 0, fields: [], reason: "الملف لازم يكون CSV (.csv)" }]);
      onParsed([]);
      setFilename(null);
      return;
    }
    setParsing(true);
    setFilename(file.name);
    try {
      const result = await parseCsvFile(file);
      onParsed(result.rows);
      setErrors(result.errors);
    } catch (err) {
      setErrors([{ rowIndex: 0, fields: [], reason: `Erreur lecture CSV: ${(err as Error).message}` }]);
      onParsed([]);
    } finally {
      setParsing(false);
    }
  }, [onParsed]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-6">
      {/* Step 1: download template */}
      <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-5">
        <div className="flex items-start gap-3 mb-3">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0054A6] text-white text-sm font-bold shrink-0">1</span>
          <div>
            <h3 className="font-bold text-slate-900 mb-1">حمّل النموذج · Télécharger le template</h3>
            <p className="text-sm text-slate-600">
              CSV فيه كل الأعمدة المطلوبة. عمّر واحد سطر لكل ملصق.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => downloadCsvTemplate()}
        >
          ⬇ template.csv
        </Button>
      </div>

      {/* Step 2: drop zone */}
      <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-5">
        <div className="flex items-start gap-3 mb-4">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0054A6] text-white text-sm font-bold shrink-0">2</span>
          <div>
            <h3 className="font-bold text-slate-900 mb-1">رفع الملف · Uploader le CSV</h3>
            <p className="text-sm text-slate-600">
              زر على المنطقة لاختيار ملف، أو اسحبو وحطو هنا.
            </p>
          </div>
        </div>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
            dragOver
              ? "border-[#F7941D] bg-orange-50"
              : "border-slate-300 bg-white hover:border-[#00AEEF] hover:bg-blue-50"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          {parsing ? (
            <p className="text-slate-600">جاري التحليل... · Analyse en cours...</p>
          ) : filename ? (
            <p className="text-slate-700">
              <span className="font-bold">{filename}</span>
              <br />
              <span className="text-sm text-slate-500">زر مرة أخرى لتغيير الملف</span>
            </p>
          ) : (
            <p className="text-slate-500">
              📁 اسحب وحط الملف هنا أو زر للاختيار
              <br />
              <span className="text-sm">Glisser-déposer ou cliquer pour choisir</span>
            </p>
          )}
        </div>
      </div>

      {/* Preview list */}
      {parsedRows.length > 0 && (
        <div className="bg-white border-2 border-green-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">
              {parsedRows.length} ملصق جاهز · {parsedRows.length} étiquette{parsedRows.length > 1 ? "s" : ""} prête{parsedRows.length > 1 ? "s" : ""}
            </h3>
            <span className="text-2xl">✓</span>
          </div>
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
            {parsedRows.slice(0, 10).map((row, i) => {
              const w = getWilayaByCode(row.receiverWilaya);
              return (
                <div key={i} className="py-2 text-sm flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-slate-400 shrink-0">#{i + 1}</span>
                  <span className="flex-1 truncate font-medium">{row.receiverName}</span>
                  <span className="text-slate-500 text-xs shrink-0">
                    {w?.name ?? row.receiverWilaya} · {row.codAmount.toLocaleString()} DZD
                  </span>
                </div>
              );
            })}
            {parsedRows.length > 10 && (
              <div className="py-2 text-center text-sm text-slate-500">
                ... و {parsedRows.length - 10} ملصق آخر
              </div>
            )}
          </div>
        </div>
      )}

      {/* Errors list */}
      {errors.length > 0 && (
        <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5">
          <h3 className="font-bold text-red-900 mb-3">
            ⚠ {errors.length} سطر فيه مشكل (ما رايحش يدخل في PDF)
          </h3>
          <div className="max-h-40 overflow-y-auto space-y-1">
            {errors.slice(0, 20).map((e, i) => (
              <div key={i} className="text-sm text-red-800">
                <span className="font-mono">Ligne {e.rowIndex}:</span> {e.reason}
              </div>
            ))}
            {errors.length > 20 && (
              <div className="text-sm text-red-600">... و {errors.length - 20} خطأ آخر</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
