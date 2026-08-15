import Papa from "papaparse";
import { getWilayaByCode, getWilayaByName } from "@/lib/wilayas";
import { generateReference } from "./referenceGen";
import type { LabelData, LabelRowError, ParsedCsv, DeliveryType } from "./labelData";
import { REQUIRED_LABEL_FIELDS } from "./labelData";

function normalizeDeliveryType(v: string): DeliveryType {
  const s = (v || "").trim().toLowerCase();
  if (s === "stopdesk" || s === "desk" || s === "stop-desk" || s === "bureau") return "stopdesk";
  return "domicile";
}

function resolveWilaya(input: string): string | null {
  const s = (input || "").trim();
  if (!s) return null;
  // Try as code
  if (/^\d{1,3}$/.test(s)) {
    const padded = s.padStart(2, "0");
    if (getWilayaByCode(padded)) return padded;
    if (getWilayaByCode(s)) return s;
  }
  // Try as name (FR or AR)
  const byName = getWilayaByName(s);
  if (byName) return byName.code;
  return null;
}

function rowToLabel(row: Record<string, string>, rowIndex: number): { label?: LabelData; error?: LabelRowError } {
  const senderWilaya = resolveWilaya(row.sender_wilaya);
  const receiverWilaya = resolveWilaya(row.receiver_wilaya);

  const label: LabelData = {
    senderName: (row.sender_name || "").trim(),
    senderPhone: (row.sender_phone || "").trim(),
    senderWilaya: senderWilaya || "",
    receiverName: (row.receiver_name || "").trim(),
    receiverPhone: (row.receiver_phone || "").trim(),
    receiverAddress: (row.receiver_address || "").trim(),
    receiverCommune: (row.receiver_commune || "").trim(),
    receiverWilaya: receiverWilaya || "",
    deliveryType: normalizeDeliveryType(row.delivery_type),
    reference: (row.order_reference || "").trim() || generateReference(),
    productName: (row.product_name || "").trim(),
    codAmount: parseInt((row.cod_amount || "0").toString().replace(/[^\d]/g, ""), 10) || 0,
    weight: parseFloat((row.weight || "1").toString().replace(",", ".")) || 1,
    notes: (row.notes || "").trim() || undefined,
  };

  const missing: string[] = [];
  for (const field of REQUIRED_LABEL_FIELDS) {
    const value = label[field];
    if (typeof value === "string" && !value.trim()) missing.push(field);
    if (typeof value === "number" && value <= 0 && field === "codAmount") missing.push(field);
  }
  if (!senderWilaya) missing.push("sender_wilaya (invalid)");
  if (!receiverWilaya) missing.push("receiver_wilaya (invalid)");

  if (missing.length > 0) {
    return {
      error: {
        rowIndex,
        fields: missing,
        reason: `Missing or invalid: ${missing.join(", ")}`,
      },
    };
  }
  return { label };
}

export function parseCsvText(text: string): ParsedCsv {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const rows: LabelData[] = [];
  const errors: LabelRowError[] = [];

  for (let i = 0; i < parsed.data.length; i++) {
    const result = rowToLabel(parsed.data[i], i + 2); // +2 because header is row 1
    if (result.label) rows.push(result.label);
    if (result.error) errors.push(result.error);
  }

  return { rows, errors };
}

export function parseCsvFile(file: File): Promise<ParsedCsv> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = (reader.result as string).replace(/^﻿/, "");
        resolve(parseCsvText(text));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file, "utf-8");
  });
}
