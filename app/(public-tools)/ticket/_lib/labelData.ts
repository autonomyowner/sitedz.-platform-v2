export type DeliveryType = "domicile" | "stopdesk";

export type LabelLanguage = "fr_ar" | "fr" | "ar" | "en";

export interface LabelData {
  // Sender
  senderName: string;
  senderPhone: string;
  senderWilaya: string; // wilaya code (e.g. "16")

  // Receiver
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  receiverCommune: string;
  receiverWilaya: string; // wilaya code

  // Delivery
  deliveryType: DeliveryType;

  // Order
  reference: string;
  productName: string;
  codAmount: number;
  weight: number;
  notes?: string;
}

export interface LabelRowError {
  rowIndex: number;
  fields: string[];
  reason: string;
}

export interface ParsedCsv {
  rows: LabelData[];
  errors: LabelRowError[];
}

export const REQUIRED_LABEL_FIELDS: Array<keyof LabelData> = [
  "senderName",
  "senderPhone",
  "senderWilaya",
  "receiverName",
  "receiverPhone",
  "receiverAddress",
  "receiverCommune",
  "receiverWilaya",
  "productName",
  "codAmount",
];
