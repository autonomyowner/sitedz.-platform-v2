export const CSV_HEADERS = [
  "sender_name",
  "sender_phone",
  "sender_wilaya",
  "receiver_name",
  "receiver_phone",
  "receiver_address",
  "receiver_commune",
  "receiver_wilaya",
  "delivery_type",
  "order_reference",
  "product_name",
  "cod_amount",
  "weight",
  "notes",
] as const;

const EXAMPLE_ROW = [
  "Boutique SiteDZ",
  "0555000000",
  "16", // Alger
  "Ahmed Boudjedra",
  "0666111222",
  "Cité 1000 Logements, Bt 5, Apt 3",
  "Oran",
  "31", // Oran
  "domicile",
  "", // auto-generated if blank
  "Sac à main cuir noir",
  "3500",
  "1.2",
  "Appeler avant livraison",
];

export function generateCsvTemplate(): string {
  const headerRow = CSV_HEADERS.join(",");
  const exampleRow = EXAMPLE_ROW
    .map((v) => (v.includes(",") || v.includes('"') ? `"${v.replace(/"/g, '""')}"` : v))
    .join(",");
  return `${headerRow}\n${exampleRow}\n`;
}

export function downloadCsvTemplate(filename = "sitedz-tickets-template.csv") {
  if (typeof window === "undefined") return;
  const blob = new Blob(["﻿" + generateCsvTemplate()], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
