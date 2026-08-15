import type { DeliveryProvider, DeliveryCredentials, DeliveryFees, CreateParcelInput, CreateParcelResult } from "./types";

// Guepex runs on the same platform as Yalidine — identical API, different host
function baseUrl(creds: DeliveryCredentials): string {
  return creds.provider === "guepex"
    ? "https://api.guepex.app/v1"
    : "https://api.yalidine.app/v1";
}

function headers(creds: DeliveryCredentials): Record<string, string> {
  return {
    "X-API-ID": creds.apiId || "",
    "X-API-TOKEN": creds.apiToken,
    "Content-Type": "application/json",
  };
}

export const yalidineProvider: DeliveryProvider = {
  async getDeliveryFees(creds: DeliveryCredentials, fromWilayaCode: number, toWilayaCode: number): Promise<DeliveryFees> {
    const res = await fetch(
      `${baseUrl(creds)}/deliveryfees/?from_wilaya_id=${fromWilayaCode}&to_wilaya_id=${toWilayaCode}`,
      { headers: headers(creds) }
    );
    if (!res.ok) {
      throw new Error(`Yalidine fees error: ${res.status}`);
    }
    const data = await res.json();
    const feeData = Array.isArray(data) ? data[0] : data;
    return {
      home_fee: feeData.home_fee ?? 0,
      desk_fee: feeData.desk_fee ?? 0,
    };
  },

  async createParcel(creds: DeliveryCredentials, input: CreateParcelInput): Promise<CreateParcelResult> {
    const nameParts = input.customerName.trim().split(/\s+/);
    const firstname = nameParts[0] || input.customerName;
    const familyname = nameParts.slice(1).join(" ") || firstname;

    const wilayaNameMap: Record<string, string> = { Algiers: "Alger" };
    const toWilayaName = wilayaNameMap[input.wilaya] || input.wilaya;

    const parcel = {
      order_id: input.orderNumber,
      from_wilaya_name: getWilayaNameByCode(parseInt(creds.originWilayaCode, 10)),
      firstname,
      familyname,
      contact_phone: input.customerPhone,
      address: input.address,
      to_commune_name: input.commune || toWilayaName,
      to_wilaya_name: toWilayaName,
      product_list: input.productName,
      price: input.codPrice,
      is_stopdesk: input.isStopDesk,
      has_exchange: false,
      weight: input.weight,
    };

    const res = await fetch(`${baseUrl(creds)}/parcels/`, {
      method: "POST",
      headers: headers(creds),
      body: JSON.stringify([parcel]),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Yalidine create parcel error: ${res.status} - ${text}`);
    }
    const data = await res.json();
    const result = Array.isArray(data) ? data[0] : data;
    if (!result.tracking) {
      throw new Error(`Yalidine: no tracking returned - ${JSON.stringify(result)}`);
    }
    return { tracking: result.tracking };
  },

  async getParcelStatus(creds: DeliveryCredentials, tracking: string): Promise<string | null> {
    const res = await fetch(`${baseUrl(creds)}/parcels/${tracking}`, {
      headers: headers(creds),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const history = data.historique || [];
    if (history.length === 0) return null;
    return history[history.length - 1]?.status || null;
  },

  async testCredentials(creds: DeliveryCredentials): Promise<boolean> {
    try {
      const res = await fetch(`${baseUrl(creds)}/wilayas/`, {
        headers: headers(creds),
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};

function getWilayaNameByCode(code: number): string {
  const wilayaNames: Record<number, string> = {
    1: "Adrar", 2: "Chlef", 3: "Laghouat", 4: "Oum El Bouaghi", 5: "Batna",
    6: "Bejaia", 7: "Biskra", 8: "Bechar", 9: "Blida", 10: "Bouira",
    11: "Tamanrasset", 12: "Tebessa", 13: "Tlemcen", 14: "Tiaret", 15: "Tizi Ouzou",
    16: "Alger", 17: "Djelfa", 18: "Jijel", 19: "Setif", 20: "Saida",
    21: "Skikda", 22: "Sidi Bel Abbes", 23: "Annaba", 24: "Guelma", 25: "Constantine",
    26: "Medea", 27: "Mostaganem", 28: "M'Sila", 29: "Mascara", 30: "Ouargla",
    31: "Oran", 32: "El Bayadh", 33: "Illizi", 34: "Bordj Bou Arreridj", 35: "Boumerdes",
    36: "El Tarf", 37: "Tindouf", 38: "Tissemsilt", 39: "El Oued", 40: "Khenchela",
    41: "Souk Ahras", 42: "Tipaza", 43: "Mila", 44: "Ain Defla", 45: "Naama",
    46: "Ain Temouchent", 47: "Ghardaia", 48: "Relizane",
  };
  return wilayaNames[code] || "Alger";
}
