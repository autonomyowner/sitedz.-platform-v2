"use client";

import { useEffect, useRef, forwardRef } from "react";
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";
import { getWilayaByCode } from "@/lib/wilayas";
import type { LabelData, LabelLanguage } from "../_lib/labelData";
import { LABEL_STAMP_AR, LABEL_STAMP_FR, LABEL_STAMP_EN } from "../_lib/darijaCopy";

interface Props {
  data: LabelData;
  language?: LabelLanguage;
  // When true, label renders at full A6 print size (100x150mm).
  printSize?: boolean;
}

const FIELD_LABELS = {
  sender: { fr: "EXPÉDITEUR", ar: "المرسل", en: "SENDER" },
  receiver: { fr: "DESTINATAIRE", ar: "المستلم", en: "RECEIVER" },
  product: { fr: "Produit", ar: "المنتج", en: "Product" },
  cod: { fr: "COD", ar: "COD", en: "COD" },
  weight: { fr: "Poids", ar: "الوزن", en: "Weight" },
  type: { fr: "Type", ar: "النوع", en: "Type" },
  phone: { fr: "Tél", ar: "الهاتف", en: "Tel" },
  domicile: { fr: "DOMICILE", ar: "للمنزل", en: "HOME" },
  stopdesk: { fr: "STOPDESK", ar: "للمكتب", en: "STOPDESK" },
  notes: { fr: "Notes", ar: "ملاحظات", en: "Notes" },
};

// For section headers we keep bilingual (legible at a glance for Algerian sellers reading both).
// For compact inline labels we use ONLY the primary language for the active direction —
// this is what caused the prior overlap bug (bilingual badges + bilingual field names
// in the same row exceeded the row width).
function sectionLabel(key: keyof typeof FIELD_LABELS, lang: LabelLanguage): string {
  const e = FIELD_LABELS[key];
  if (lang === "fr") return e.fr;
  if (lang === "ar") return e.ar;
  if (lang === "en") return e.en;
  return `${e.fr} · ${e.ar}`;
}

function compactLabel(key: keyof typeof FIELD_LABELS, lang: LabelLanguage): string {
  const e = FIELD_LABELS[key];
  if (lang === "ar" || lang === "fr_ar") return e.ar;
  if (lang === "en") return e.en;
  return e.fr;
}

function stampForLang(lang: LabelLanguage): string {
  if (lang === "fr") return LABEL_STAMP_FR;
  if (lang === "ar") return LABEL_STAMP_AR;
  if (lang === "en") return LABEL_STAMP_EN;
  return `${LABEL_STAMP_FR} · ${LABEL_STAMP_AR}`;
}

export const LabelPreview = forwardRef<HTMLDivElement, Props>(function LabelPreview(
  { data, language = "fr_ar" },
  ref
) {
  const barcodeRef = useRef<SVGSVGElement>(null);
  const qrRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (barcodeRef.current && data.reference) {
      try {
        JsBarcode(barcodeRef.current, data.reference, {
          format: "CODE128",
          width: 1.6,
          height: 50,
          displayValue: false,
          margin: 0,
          background: "#ffffff",
          lineColor: "#000000",
        });
      } catch {
        // invalid reference — skip
      }
    }
  }, [data.reference]);

  useEffect(() => {
    if (qrRef.current && data.reference) {
      QRCode.toCanvas(
        qrRef.current,
        `https://www.sitedz.com/ticket?ref=${encodeURIComponent(data.reference)}`,
        {
          width: 80,
          margin: 0,
          color: { dark: "#000000", light: "#ffffff" },
        }
      ).catch(() => {});
    }
  }, [data.reference]);

  const senderWilaya = getWilayaByCode(data.senderWilaya);
  const receiverWilaya = getWilayaByCode(data.receiverWilaya);

  const wilayaLabel = (w?: { name: string; nameAr: string }) => {
    if (!w) return "—";
    if (language === "fr" || language === "en") return w.name;
    if (language === "ar") return w.nameAr;
    return `${w.name} · ${w.nameAr}`;
  };

  const typeLabel =
    data.deliveryType === "stopdesk"
      ? compactLabel("stopdesk", language)
      : compactLabel("domicile", language);

  const dir = language === "ar" || language === "fr_ar" ? "rtl" : "ltr";

  // CSS shared style helpers — kept inline for html-to-image fidelity (no external classes).
  const cellLabelStyle: React.CSSProperties = {
    fontSize: "7pt",
    color: "#666",
    fontWeight: 600,
    letterSpacing: "0.3px",
    textTransform: "uppercase",
  };

  return (
    <div
      ref={ref}
      data-label-root
      dir={dir}
      style={{
        width: "100mm",
        height: "150mm",
        background: "#ffffff",
        color: "#000000",
        padding: "5mm",
        boxSizing: "border-box",
        fontFamily: "var(--font-plus-jakarta, sans-serif), var(--font-cairo, sans-serif)",
        fontSize: "9.5pt",
        lineHeight: 1.25,
        border: "1px solid #000",
        display: "flex",
        flexDirection: "column",
        gap: "2mm",
      }}
    >
      {/* Header: TICKET title + QR */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontWeight: 700, fontSize: "9pt", letterSpacing: "0.8px" }}>
          TICKET
        </div>
        <canvas ref={qrRef} width={80} height={80} style={{ width: "16mm", height: "16mm" }} />
      </div>

      {/* Barcode + reference */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1mm" }}>
        <svg ref={barcodeRef} style={{ width: "85mm", height: "12mm" }} />
        <div style={{ fontFamily: "monospace", fontSize: "9pt", fontWeight: 600, letterSpacing: "1px" }}>
          {data.reference}
        </div>
      </div>

      {/* Sender */}
      <div style={{ borderTop: "1px solid #000", paddingTop: "1.5mm" }}>
        <div style={{ ...cellLabelStyle, marginBottom: "0.5mm" }}>{sectionLabel("sender", language)}</div>
        <div style={{ fontWeight: 600, fontSize: "10pt" }}>{data.senderName || "—"}</div>
        <div style={{ fontSize: "8.5pt" }}>
          {data.senderPhone}
          {data.senderPhone && senderWilaya ? " · " : ""}
          {wilayaLabel(senderWilaya)}
        </div>
      </div>

      {/* Receiver — grows to fill remaining vertical space */}
      <div style={{ borderTop: "1px solid #000", paddingTop: "1.5mm", flex: 1, minHeight: 0 }}>
        <div style={{ ...cellLabelStyle, marginBottom: "0.5mm" }}>{sectionLabel("receiver", language)}</div>
        <div style={{ fontWeight: 700, fontSize: "11.5pt", wordBreak: "break-word" }}>
          {data.receiverName || "—"}
        </div>
        <div style={{ fontSize: "8.5pt", wordBreak: "break-word" }}>{data.receiverAddress}</div>
        <div style={{ fontSize: "9pt", fontWeight: 600 }}>
          {data.receiverCommune}
          {data.receiverCommune && receiverWilaya ? ", " : ""}
          {wilayaLabel(receiverWilaya)}
        </div>
        <div style={{ fontSize: "9pt", marginTop: "0.5mm" }}>
          {compactLabel("phone", language)}:{" "}
          <span style={{ fontWeight: 600 }}>{data.receiverPhone}</span>
        </div>
      </div>

      {/* Order details — restructured as a stacked grid to prevent overlap.
          Previous layout used flex space-between which collided when product names
          were long, COD numbers were large, and the STOPDESK badge wrapped. */}
      <div style={{ borderTop: "1px solid #000", paddingTop: "1.5mm", display: "flex", flexDirection: "column", gap: "1mm" }}>
        {/* Row 1: Product (full width, ellipsis if overflow) */}
        <div style={{ display: "flex", alignItems: "baseline", gap: "1.5mm", minWidth: 0 }}>
          <span style={cellLabelStyle}>{compactLabel("product", language)}:</span>
          <span
            style={{
              fontWeight: 600,
              fontSize: "9.5pt",
              flex: 1,
              minWidth: 0,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {data.productName || "—"}
          </span>
        </div>

        {/* Row 2: COD prominent, full width */}
        <div style={{ display: "flex", alignItems: "baseline", gap: "1.5mm" }}>
          <span style={cellLabelStyle}>{compactLabel("cod", language)}:</span>
          <span style={{ fontWeight: 800, fontSize: "13pt", flex: 1 }}>
            {data.codAmount.toLocaleString()} DZD
          </span>
        </div>

        {/* Row 3: Weight + Type badge — fixed grid, no flex space-between (was the overlap bug) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto",
            alignItems: "center",
            gap: "2mm",
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: "1.5mm" }}>
            <span style={cellLabelStyle}>{compactLabel("weight", language)}:</span>
            <span style={{ fontWeight: 600, fontSize: "9.5pt" }}>{data.weight} kg</span>
          </div>
          <span
            style={{
              fontWeight: 700,
              background: "#000",
              color: "#fff",
              padding: "1mm 3mm",
              fontSize: "9pt",
              letterSpacing: "0.5px",
              whiteSpace: "nowrap",
              borderRadius: "1mm",
            }}
          >
            {typeLabel}
          </span>
        </div>

        {data.notes && (
          <div
            style={{
              marginTop: "1mm",
              fontSize: "8pt",
              borderTop: "1px dashed #999",
              paddingTop: "1mm",
              wordBreak: "break-word",
            }}
          >
            <span style={{ fontWeight: 600 }}>{compactLabel("notes", language)}: </span>
            {data.notes}
          </div>
        )}
      </div>

      {/* Footer stamp */}
      <div
        style={{
          borderTop: "1px solid #000",
          paddingTop: "1mm",
          textAlign: "center",
          fontSize: "7pt",
          color: "#444",
        }}
      >
        {stampForLang(language)}
      </div>
    </div>
  );
});
