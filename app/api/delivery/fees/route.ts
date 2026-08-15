import { NextResponse } from "next/server";
import { api } from "@/convex/_generated/api";

let _convex: import('convex/browser').ConvexHttpClient;
function getConvex() {
  if (!_convex) {
    const { ConvexHttpClient } = require('convex/browser');
    _convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  }
  return _convex;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");
    const toWilaya = searchParams.get("toWilaya");
    const deliveryType = searchParams.get("deliveryType") === "office" ? "office" : "home";

    if (!slug || !toWilaya) {
      return NextResponse.json({ available: false }, { status: 400 });
    }

    // Fee is computed inside Convex so carrier credentials never reach this route.
    const result = await getConvex().action(api.delivery.getDeliveryFeeBySlug, {
      slug,
      toWilaya,
      deliveryType,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Delivery fee error:", error);
    return NextResponse.json({ available: false });
  }
}
