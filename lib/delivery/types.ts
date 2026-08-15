export type DeliveryProviderType = "yalidine" | "guepex" | "zr_express" | "procolis" | "maystro" | "ecotrack" | "noest";

export interface DeliveryCredentials {
  provider: DeliveryProviderType;
  apiToken: string;
  apiId?: string;      // Yalidine/Guepex API ID, Noest user GUID
  apiKey?: string;     // Procolis, ZR Express
  baseUrl?: string;    // Ecotrack: the delivery company's platform URL (e.g. https://worldexpress.ecotrack.dz)
  originWilayaCode: string;
  defaultWeight?: number;
}

export interface DeliveryFees {
  home_fee: number;
  desk_fee: number;
}

export interface CreateParcelInput {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  address: string;
  commune: string;
  wilaya: string;
  wilayaCode: number;
  productName: string;
  codPrice: number;
  isStopDesk: boolean;
  weight: number;
}

export interface CreateParcelResult {
  tracking: string;
}

export interface DeliveryProvider {
  getDeliveryFees(creds: DeliveryCredentials, fromWilayaCode: number, toWilayaCode: number): Promise<DeliveryFees>;
  createParcel(creds: DeliveryCredentials, input: CreateParcelInput): Promise<CreateParcelResult>;
  getParcelStatus?(creds: DeliveryCredentials, tracking: string): Promise<string | null>;
  testCredentials(creds: DeliveryCredentials): Promise<boolean>;
}

export const PROVIDER_LABELS: Record<DeliveryProviderType, string> = {
  yalidine: "Yalidine",
  guepex: "Guepex",
  zr_express: "ZR Express",
  procolis: "Procolis",
  maystro: "Maystro",
  ecotrack: "Ecotrack",
  noest: "Noest Express",
};

// Ecotrack is a white-label platform: dozens of Algerian couriers run on it,
// each on its own subdomain. The seller picks their company (or enters a
// custom URL given by their delivery company).
export const ECOTRACK_COMPANIES: { label: string; url: string }[] = [
  { label: "DHD Livraison", url: "https://dhd.ecotrack.dz" },
  { label: "Anderson E-commerce", url: "https://anderson-ecommerce.ecotrack.dz" },
  { label: "Rex Livraison", url: "https://rex.ecotrack.dz" },
];

// Ecotrack is the ONLY provider whose base URL is seller-supplied, so it is the
// one SSRF surface: the server fetches this origin with the carrier Bearer token
// attached. Restrict it to `*.ecotrack.dz` hosts and reject anything that could
// point at internal infrastructure (IP literals, localhost, link-local).
// `http://` is accepted because couriers hand their sellers plain-http links —
// the scheme is upgraded to https on normalize, never fetched as http.
export function isAllowedEcotrackUrl(raw: string | undefined): boolean {
  let url = (raw || "").trim();
  if (!url) return false;
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  const host = parsed.hostname.toLowerCase();
  // No IP literals (IPv4/IPv6), no localhost
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return false;
  if (host === "localhost" || host.endsWith(".localhost")) return false;
  if (host.includes(":")) return false; // bracketed IPv6 / port-in-host
  // Must be the ecotrack.dz platform (or a sub-host of it)
  return host === "ecotrack.dz" || host.endsWith(".ecotrack.dz");
}

// Legacy configs were saved before `baseUrl` existed — those sellers are all on
// DHD, so an empty URL keeps defaulting there. A *non-empty but disallowed* URL
// must NOT fall back: silently testing/sending against DHD instead of the
// seller's own company is how a bad URL passes "Test Connection" and then fails
// at order time. Throw so the failure is visible where it happens.
export function normalizeEcotrackUrl(raw: string | undefined): string {
  const url = (raw || "").trim();
  if (!url) return "https://dhd.ecotrack.dz";
  if (!isAllowedEcotrackUrl(url)) {
    throw new Error(
      `Invalid Ecotrack URL "${url}". It must be your company's *.ecotrack.dz address.`
    );
  }
  const withScheme = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  // Keep only the host (sellers often paste dashboard paths), force https, and
  // drop any port so the origin can't be redirected to an odd internal service.
  const parsed = new URL(withScheme);
  return `https://${parsed.hostname}`;
}
