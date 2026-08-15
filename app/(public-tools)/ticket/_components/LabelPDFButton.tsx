"use client";

import { useState, useCallback, useRef } from "react";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import { createRoot, type Root } from "react-dom/client";
import Button from "@/components/ui/Button";
import { LabelPreview } from "./LabelPreview";
import type { LabelData, LabelLanguage } from "../_lib/labelData";

interface Props {
  // For single mode: one item. For bulk: many items.
  labels: LabelData[];
  language: LabelLanguage;
  filename: string;
  onGenerated?: () => void;
  disabled?: boolean;
  children?: React.ReactNode;
}

// Renders a hidden label DOM off-screen, captures it, then unmounts.
async function captureLabelToPng(label: LabelData, language: LabelLanguage): Promise<string> {
  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-99999px";
  host.style.top = "0";
  host.style.background = "#ffffff";
  document.body.appendChild(host);

  let root: Root | null = null;
  try {
    root = createRoot(host);
    await new Promise<void>((resolve) => {
      root!.render(<LabelPreview data={label} language={language} printSize />);
      // Wait two animation frames so jsbarcode + qrcode effects run
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    // Give canvases an extra tick to finish drawing
    await new Promise((r) => setTimeout(r, 100));

    const node = host.firstElementChild as HTMLElement | null;
    if (!node) throw new Error("Label root not mounted");

    // 3.78 px/mm at 96dpi. We render at ~3x scale for crisp print.
    const dataUrl = await toPng(node, {
      pixelRatio: 3,
      cacheBust: true,
      backgroundColor: "#ffffff",
    });
    return dataUrl;
  } finally {
    try { root?.unmount(); } catch {}
    try { document.body.removeChild(host); } catch {}
  }
}

export function LabelPDFButton({ labels, language, filename, onGenerated, disabled, children }: Props) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const cancelRef = useRef(false);

  const handleClick = useCallback(async () => {
    if (busy || labels.length === 0) return;
    setBusy(true);
    cancelRef.current = false;
    setProgress({ done: 0, total: labels.length });

    const pdf = new jsPDF({
      unit: "mm",
      format: [100, 150],
      orientation: "portrait",
      compress: true,
    });

    try {
      for (let i = 0; i < labels.length; i++) {
        if (cancelRef.current) break;
        const png = await captureLabelToPng(labels[i], language);
        if (i > 0) pdf.addPage([100, 150], "portrait");
        pdf.addImage(png, "PNG", 0, 0, 100, 150, undefined, "FAST");
        setProgress({ done: i + 1, total: labels.length });
      }

      pdf.save(filename);
      onGenerated?.();
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("PDF generation failed. Check console for details.");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }, [busy, labels, language, filename, onGenerated]);

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="primary"
        size="lg"
        onClick={handleClick}
        disabled={disabled || busy || labels.length === 0}
        className="w-full"
      >
        {busy && progress
          ? `جاري التوليد... ${progress.done} / ${progress.total}`
          : children ?? `حمّل PDF (${labels.length} ملصق${labels.length === 1 ? "" : "ات"})`}
      </Button>
      {busy && progress && (
        <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
          <div
            className="bg-[#F7941D] h-full transition-all duration-200"
            style={{ width: `${(progress.done / progress.total) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
