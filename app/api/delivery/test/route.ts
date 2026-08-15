import { NextResponse } from "next/server";
import { getProvider } from "@/lib/delivery";
import type { DeliveryProviderType } from "@/lib/delivery";
import { isAuthenticated } from "@/lib/auth-server";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    // Authenticated sellers only — this route makes the server fetch a
    // provider URL with supplied credentials; leaving it open turns it into a
    // credential-testing oracle / SSRF proxy. (Ecotrack baseUrl is additionally
    // host-restricted inside the adapter via normalizeEcotrackUrl.)
    if (!(await isAuthenticated())) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (rateLimit(request, "delivery-test", 20)) {
      return NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 });
    }

    const { provider: providerType, apiId, apiToken, apiKey, baseUrl } = await request.json();

    if (!apiToken) {
      return NextResponse.json({ success: false, error: "Missing credentials" }, { status: 400 });
    }

    const type = (providerType || "yalidine") as DeliveryProviderType;
    const provider = getProvider(type);

    const success = await provider.testCredentials({
      provider: type,
      apiToken,
      apiId,
      apiKey,
      baseUrl,
      originWilayaCode: "16",
    });

    return NextResponse.json({ success });
  } catch {
    return NextResponse.json({ success: false, error: "Test failed" }, { status: 500 });
  }
}
