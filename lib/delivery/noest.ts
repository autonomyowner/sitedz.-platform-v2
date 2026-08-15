import type { DeliveryProvider, DeliveryCredentials, DeliveryFees, CreateParcelInput, CreateParcelResult } from "./types";

// Noest Express (Nord et Ouest) — https://app.noest-dz.com
// Auth: api_token + user_guid sent in every request body.
// We store api_token in creds.apiToken and user_guid in creds.apiId.
const BASE_URL = "https://app.noest-dz.com/api/public";

function authBody(creds: DeliveryCredentials): Record<string, string> {
  return {
    api_token: creds.apiToken,
    user_guid: creds.apiId || "",
  };
}

async function post(creds: DeliveryCredentials, path: string, body: Record<string, unknown> = {}): Promise<Response> {
  return fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ ...authBody(creds), ...body }),
  });
}

// Stop-desk orders require a station_code. Stations are keyed by
// zero-padded wilaya id + letter (e.g. "16A" for Alger).
async function findStationCode(creds: DeliveryCredentials, wilayaCode: number): Promise<string | null> {
  const res = await post(creds, "/desks");
  if (!res.ok) return null;
  const data = await res.json();
  const prefix = String(wilayaCode).padStart(2, "0");
  for (const key of Object.keys(data || {})) {
    if (key.startsWith(prefix)) {
      return data[key]?.code || key.replace(/^0/, "");
    }
  }
  return null;
}

export const noestProvider: DeliveryProvider = {
  async getDeliveryFees(creds: DeliveryCredentials, _fromWilayaCode: number, toWilayaCode: number): Promise<DeliveryFees> {
    const res = await post(creds, "/fees");
    if (!res.ok) {
      throw new Error(`Noest fees error: ${res.status}`);
    }
    const data = await res.json();
    const delivery = data?.tarifs?.delivery?.[String(toWilayaCode)] ?? data?.tarifs?.delivery?.[toWilayaCode];
    if (!delivery) {
      throw new Error(`Noest: no tariff for wilaya ${toWilayaCode}`);
    }
    return {
      home_fee: Number(delivery.tarif) || 0,
      desk_fee: Number(delivery.tarif_stopdesk ?? delivery.tarif) || 0,
    };
  },

  async createParcel(creds: DeliveryCredentials, input: CreateParcelInput): Promise<CreateParcelResult> {
    let stationCode = "";
    if (input.isStopDesk) {
      stationCode = (await findStationCode(creds, input.wilayaCode)) || "";
    }
    const useStopDesk = input.isStopDesk && !!stationCode;

    const res = await post(creds, "/create/order", {
      reference: input.orderNumber,
      client: input.customerName,
      phone: input.customerPhone.replace(/\D/g, "").slice(0, 10),
      adresse: input.address || `${input.commune}, ${input.wilaya}`,
      wilaya_id: input.wilayaCode,
      commune: input.commune || input.wilaya,
      montant: input.codPrice,
      produit: input.productName,
      type_id: 1,           // 1 = delivery
      poids: Math.max(1, Math.round(input.weight)),
      stop_desk: useStopDesk ? 1 : 0,
      ...(useStopDesk ? { station_code: stationCode } : {}),
      stock: 0,
      can_open: 1,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Noest create order error: ${res.status} - ${text}`);
    }
    const data = await res.json();
    if (!data?.tracking) {
      throw new Error(`Noest: no tracking returned - ${JSON.stringify(data)}`);
    }

    // Orders stay in draft until validated; validate so the parcel enters the pipeline.
    const validRes = await post(creds, "/valid/order", { tracking: data.tracking });
    if (!validRes.ok) {
      console.error(`Noest: order ${data.tracking} created but validation failed (${validRes.status})`);
    }

    return { tracking: data.tracking };
  },

  async getParcelStatus(creds: DeliveryCredentials, tracking: string): Promise<string | null> {
    const res = await post(creds, "/get/trackings/info", { trackings: [tracking] });
    if (!res.ok) return null;
    const data = await res.json();
    const activity = data?.[tracking]?.activity;
    if (!Array.isArray(activity) || activity.length === 0) return null;
    // Most recent event first in Noest responses; fall back to last element
    const latest = activity[0] || activity[activity.length - 1];
    return latest?.event || latest?.event_key || null;
  },

  async testCredentials(creds: DeliveryCredentials): Promise<boolean> {
    try {
      const res = await post(creds, "/fees");
      if (!res.ok) return false;
      const data = await res.json();
      return !!data?.tarifs;
    } catch {
      return false;
    }
  },
};
