import type { DeliveryProvider, DeliveryCredentials, DeliveryFees, CreateParcelInput, CreateParcelResult } from "./types";

const BASE_URL = "https://backend.maystro-delivery.com/api";

function headers(creds: DeliveryCredentials): Record<string, string> {
  return {
    Authorization: `Token ${creds.apiToken}`,
    "Content-Type": "application/json",
  };
}

export const maystroProvider: DeliveryProvider = {
  // Maystro uses flat-rate pricing — fees are part of account config, not API-fetched per wilaya
  // We return a fixed fee that sellers can override in their settings
  async getDeliveryFees(_creds: DeliveryCredentials, _fromWilayaCode: number, _toWilayaCode: number): Promise<DeliveryFees> {
    // Maystro doesn't expose a per-wilaya fee API
    // Return 0 — actual fees are calculated by Maystro on their side
    return { home_fee: 0, desk_fee: 0 };
  },

  async createParcel(creds: DeliveryCredentials, input: CreateParcelInput): Promise<CreateParcelResult> {
    const res = await fetch(`${BASE_URL}/stores/orders/`, {
      method: "POST",
      headers: headers(creds),
      body: JSON.stringify({
        reference: input.orderNumber,
        destination_text: `${input.commune || input.wilaya}, ${input.wilaya}`,
        customer_name: input.customerName,
        customer_phone: input.customerPhone,
        address: input.address || `${input.commune}, ${input.wilaya}`,
        product_name: input.productName,
        price: input.codPrice,
        wilaya: input.wilaya,
        commune: input.commune || input.wilaya,
        is_stopdesk: input.isStopDesk,
        weight: input.weight,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Maystro create order error: ${res.status} - ${text}`);
    }
    const data = await res.json();
    const tracking = data.code || data.tracking || data.id?.toString();
    if (!tracking) {
      throw new Error(`Maystro: no tracking returned - ${JSON.stringify(data)}`);
    }
    return { tracking };
  },

  async getParcelStatus(creds: DeliveryCredentials, tracking: string): Promise<string | null> {
    const res = await fetch(`${BASE_URL}/stores/orders/${tracking}/`, {
      headers: headers(creds),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.status || data.status_display || null;
  },

  async testCredentials(creds: DeliveryCredentials): Promise<boolean> {
    try {
      const res = await fetch(`${BASE_URL}/stores/orders/?page_size=1`, {
        headers: headers(creds),
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};
