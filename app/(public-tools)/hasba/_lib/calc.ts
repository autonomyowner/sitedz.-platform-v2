// Pure COD profit math for the /hasba calculator.
// No React, no side effects — easy to reason about and verify.
//
// All money in DZD. Everything is expressed PER DELIVERED ORDER so the
// money-flow breakdown sums cleanly to the selling price (price = product +
// delivery + ads + return-loss + profit). Returns and ad spend are blended in:
// each delivered order carries its fair share of the failed/returned orders.

export type DeliveryPaidBy = "customer" | "seller";

export interface CalcInputs {
  cost: number; // سعر الجملة — wholesale buy price per unit
  price: number; // سعر البيع — product price charged to the customer (COD)
  deliveryFee: number; // فري الليفريزون
  deliveryPaidBy: DeliveryPaidBy; // who absorbs the delivery fee
  returnFee: number; // فري الرتور — seller always pays this on a returned parcel
  confirmFee: number; // فري التأكيد — call-center charge per confirmed order
  packFee: number; // فري التخزين والتغليف — storage + packaging per shipped parcel
  adCostPerLead: number; // كوست البيبليسيتي لكل ليد
  confirmRate: number; // نسبة التأكيد, percent 1..100
  returnRate: number; // نسبة الرتور, percent 0..99
}

export interface CalcBreakdown {
  product: number; // C
  delivery: number; // D (0 if customer pays)
  ads: number; // ad spend allocated per delivered order
  returns: number; // return-fee loss allocated per delivered order
  confirm: number; // confirmation fee allocated per delivered order
  packaging: number; // storage + packaging allocated per delivered order
  profit: number; // what's left
}

export interface CalcResult {
  profitPerDelivered: number; // headline number
  margin: number; // profit / price, percent
  breakEvenPrice: number; // price at which profit = 0
  adPerConfirmed: number; // ad spend to land one confirmed order
  breakdown: CalcBreakdown; // splits the selling price; sums to `price`
}

// Clamp helpers keep the math safe regardless of user input.
const clamp = (v: number, min: number, max: number) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min;
const nonNeg = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

export function computeProfit(input: CalcInputs): CalcResult {
  const C = nonNeg(input.cost);
  const P = nonNeg(input.price);
  const D = input.deliveryPaidBy === "seller" ? nonNeg(input.deliveryFee) : 0;
  const Rfee = nonNeg(input.returnFee);
  const confFee = nonNeg(input.confirmFee);
  const packFee = nonNeg(input.packFee);
  const adLead = nonNeg(input.adCostPerLead);

  // confirmRate must be > 0 (divide); returnRate must be < 100 (divide by 1-r).
  const conf = clamp(input.confirmRate, 1, 100) / 100;
  const r = clamp(input.returnRate, 0, 99) / 100;
  const delivered = 1 - r; // share of confirmed orders that actually land

  const adPerDelivered = adLead / conf / delivered;
  const returnsPerDelivered = (r * Rfee) / delivered;
  // Confirmation + packaging are paid on every confirmed order that ships
  // (returns included), so each delivered order carries the full per-confirmed
  // cost spread over the delivered share — same blending as ads/returns.
  const confirmPerDelivered = confFee / delivered;
  const packPerDelivered = packFee / delivered;

  const adPerConfirmed = adLead / conf;
  const profitPerDelivered =
    P - C - D - adPerDelivered - returnsPerDelivered - confirmPerDelivered - packPerDelivered;
  const breakEvenPrice =
    C + D + adPerDelivered + returnsPerDelivered + confirmPerDelivered + packPerDelivered;
  const margin = P > 0 ? (profitPerDelivered / P) * 100 : 0;

  return {
    profitPerDelivered,
    margin,
    breakEvenPrice,
    adPerConfirmed,
    breakdown: {
      product: C,
      delivery: D,
      ads: adPerDelivered,
      returns: returnsPerDelivered,
      confirm: confirmPerDelivered,
      packaging: packPerDelivered,
      profit: profitPerDelivered,
    },
  };
}

// Price needed to net `targetProfit` DZD per delivered order.
// Because profit is linear in price, this is simply break-even + target.
export function recommendPrice(input: CalcInputs, targetProfit: number): number {
  return computeProfit(input).breakEvenPrice + nonNeg(targetProfit);
}

export function monthlyProfit(profitPerDelivered: number, ordersPerDay: number): number {
  return profitPerDelivered * nonNeg(ordersPerDay) * 30;
}

export const DEFAULT_INPUTS: CalcInputs = {
  cost: 4000,
  price: 7500,
  deliveryFee: 600,
  deliveryPaidBy: "customer",
  returnFee: 300,
  confirmFee: 50,
  packFee: 50,
  adCostPerLead: 200,
  confirmRate: 60,
  returnRate: 25,
};
