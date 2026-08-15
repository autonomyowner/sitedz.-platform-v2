import type { DeliveryProvider, DeliveryProviderType } from "./types";
import { yalidineProvider } from "./yalidine";
import { procolisProvider } from "./procolis";
import { maystroProvider } from "./maystro";
import { ecotrackProvider } from "./ecotrack";
import { noestProvider } from "./noest";

export type { DeliveryProvider, DeliveryProviderType, DeliveryCredentials, DeliveryFees, CreateParcelInput, CreateParcelResult } from "./types";
export { PROVIDER_LABELS, ECOTRACK_COMPANIES, normalizeEcotrackUrl } from "./types";

const providers: Record<DeliveryProviderType, DeliveryProvider> = {
  yalidine: yalidineProvider,
  guepex: yalidineProvider,      // Guepex runs on the Yalidine platform (api.guepex.app)
  zr_express: procolisProvider,  // ZR Express uses Procolis API format
  procolis: procolisProvider,
  maystro: maystroProvider,
  ecotrack: ecotrackProvider,
  noest: noestProvider,
};

export function getProvider(type: DeliveryProviderType): DeliveryProvider {
  const provider = providers[type];
  if (!provider) {
    throw new Error(`Unknown delivery provider: ${type}`);
  }
  return provider;
}
