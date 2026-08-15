import type { DeliveryProvider, DeliveryCredentials, DeliveryFees, CreateParcelInput, CreateParcelResult } from "./types";

import { normalizeEcotrackUrl } from "./types";

// Ecotrack is a platform shared by many Algerian couriers — each company has
// its own host (e.g. anderson-ecommerce.ecotrack.dz). The seller's company
// URL is stored in creds.baseUrl; DHD remains the default for legacy configs.
function baseUrl(creds: DeliveryCredentials): string {
  return normalizeEcotrackUrl(creds.baseUrl);
}

function headers(creds: DeliveryCredentials): Record<string, string> {
  return {
    Authorization: `Bearer ${creds.apiToken}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

// Ecotrack validates `telephone` as numeric, 9-10 digits — a stored phone with
// spaces, dashes or a +213 prefix is rejected with a 422.
export function normalizeDzPhone(raw: string | undefined): string {
  let digits = (raw || "").replace(/\D/g, "");
  if (digits.startsWith("00213")) digits = digits.slice(5);
  else if (digits.startsWith("213")) digits = digits.slice(3);
  if (digits.length === 9) digits = `0${digits}`;
  if (digits.length < 9 || digits.length > 10) {
    throw new Error(`Invalid phone number "${raw}" — Ecotrack expects 9-10 digits`);
  }
  return digits;
}

export const ecotrackProvider: DeliveryProvider = {
  // GET /api/v1/get/fees takes no parameters — it returns every wilaya at once
  // under `livraison`, so we pick the destination row ourselves.
  async getDeliveryFees(creds: DeliveryCredentials, _fromWilayaCode: number, toWilayaCode: number): Promise<DeliveryFees> {
    const res = await fetch(`${baseUrl(creds)}/api/v1/get/fees`, { headers: headers(creds) });
    if (!res.ok) {
      throw new Error(`Ecotrack fees error: ${res.status}`);
    }
    const data = await res.json();
    const rows: Record<string, unknown>[] = Array.isArray(data?.livraison) ? data.livraison : [];
    const row = rows.find((w) => Number(w.wilaya_id) === toWilayaCode);
    if (!row) {
      // Tariff key names vary slightly between Ecotrack instances — log what we
      // actually got so a mismatch is diagnosable from production logs.
      console.error("Ecotrack fees: no row for wilaya", toWilayaCode, "keys:", Object.keys(data ?? {}));
      return { home_fee: 0, desk_fee: 0 };
    }
    const num = (...keys: string[]): number | undefined => {
      for (const k of keys) {
        const v = row[k];
        if (typeof v === "number") return v;
        if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
      }
      return undefined;
    };
    const home = num("tarif", "prix", "domicile", "home_fee") ?? 0;
    const desk = num("tarif_stopdesk", "prix_stopdesk", "stopdesk", "desk_fee") ?? home;
    return { home_fee: home, desk_fee: desk };
  },

  async createParcel(creds: DeliveryCredentials, input: CreateParcelInput): Promise<CreateParcelResult> {
    const res = await fetch(`${baseUrl(creds)}/api/v1/create/order`, {
      method: "POST",
      headers: headers(creds),
      body: JSON.stringify({
        reference: input.orderNumber,
        nom_client: input.customerName,
        telephone: normalizeDzPhone(input.customerPhone),
        adresse: input.address || `${input.commune}, ${input.wilaya}`,
        commune: input.commune || input.wilaya,
        code_wilaya: input.wilayaCode,
        montant: input.codPrice,
        produit: input.productName,
        type: 1, // 1 = livraison, 2 = échange, 3 = pickup, 4 = recouvrement
        stop_desk: input.isStopDesk ? 1 : 0,
        poids: input.weight,
        remarque: "",
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Ecotrack create order error: ${res.status} - ${text}`);
    }
    const data = await res.json();
    // Ecotrack answers 200 with { success: false, message } on logical failures
    if (data?.success === false) {
      throw new Error(`Ecotrack rejected the order: ${data.message ?? "unknown reason"}`);
    }
    const tracking = data.tracking || data.code_suivi || data.reference;
    if (!tracking) {
      throw new Error(`Ecotrack: no tracking returned - ${JSON.stringify(data)}`);
    }
    return { tracking };
  },

  // Ecotrack doesn't have a public tracking API
  async getParcelStatus(): Promise<string | null> {
    return null;
  },

  async testCredentials(creds: DeliveryCredentials): Promise<boolean> {
    try {
      const res = await fetch(`${baseUrl(creds)}/api/v1/get/wilayas`, {
        headers: headers(creds),
      });
      // 401/403 = bad token; anything other than 200 is not a working connection
      return res.status === 200;
    } catch {
      return false;
    }
  },
};
