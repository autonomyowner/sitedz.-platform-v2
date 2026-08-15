import type { DeliveryProvider, DeliveryCredentials, DeliveryFees, CreateParcelInput, CreateParcelResult } from "./types";

// Procolis and ZR Express share the same API format
// ZR Express uses a different base URL
const PROCOLIS_BASE_URL = "https://procolis.com/api_v1";
const ZR_EXPRESS_BASE_URL = "https://api.zrexpress.com/api_v1";

function getBaseUrl(provider: string): string {
  return provider === "zr_express" ? ZR_EXPRESS_BASE_URL : PROCOLIS_BASE_URL;
}

function headers(creds: DeliveryCredentials): Record<string, string> {
  return {
    token: creds.apiToken,
    key: creds.apiKey || "",
    "Content-Type": "application/json",
  };
}

export const procolisProvider: DeliveryProvider = {
  async getDeliveryFees(creds: DeliveryCredentials, fromWilayaCode: number, toWilayaCode: number): Promise<DeliveryFees> {
    const base = getBaseUrl(creds.provider);
    const res = await fetch(`${base}/tarification`, {
      method: "POST",
      headers: headers(creds),
      body: JSON.stringify({
        wilaya_depart: String(fromWilayaCode),
        wilaya_destination: String(toWilayaCode),
      }),
    });
    if (!res.ok) {
      throw new Error(`${creds.provider} fees error: ${res.status}`);
    }
    const data = await res.json();
    return {
      home_fee: data.tarif_domicile ?? data.home_fee ?? 0,
      desk_fee: data.tarif_stopdesk ?? data.desk_fee ?? 0,
    };
  },

  async createParcel(creds: DeliveryCredentials, input: CreateParcelInput): Promise<CreateParcelResult> {
    const base = getBaseUrl(creds.provider);
    const res = await fetch(`${base}/add_colis`, {
      method: "POST",
      headers: headers(creds),
      body: JSON.stringify({
        Ession: input.orderNumber,
        Nom: input.customerName,
        Telephone: input.customerPhone,
        Adresse: input.address,
        Commune: input.commune || input.wilaya,
        Wilaya: input.wilaya,
        Produit: input.productName,
        Prix: input.codPrice,
        is_stopdesk: input.isStopDesk ? 1 : 0,
        Poids: input.weight,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`${creds.provider} create parcel error: ${res.status} - ${text}`);
    }
    const data = await res.json();
    const tracking = data.tracking || data.code_suivi || data.Tracking;
    if (!tracking) {
      throw new Error(`${creds.provider}: no tracking returned - ${JSON.stringify(data)}`);
    }
    return { tracking };
  },

  async getParcelStatus(creds: DeliveryCredentials, tracking: string): Promise<string | null> {
    const base = getBaseUrl(creds.provider);
    const res = await fetch(`${base}/lire`, {
      method: "POST",
      headers: headers(creds),
      body: JSON.stringify({ tracking }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.statut || data.status || null;
  },

  async testCredentials(creds: DeliveryCredentials): Promise<boolean> {
    try {
      const base = getBaseUrl(creds.provider);
      const res = await fetch(`${base}/tarification`, {
        method: "POST",
        headers: headers(creds),
        body: JSON.stringify({
          wilaya_depart: "16",
          wilaya_destination: "16",
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};
