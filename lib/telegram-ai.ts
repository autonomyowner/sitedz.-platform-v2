// Telegram product AI — extracts a product (name + description + price + quantity)
// from a photo + freeform caption sent to the SiteDZ Telegram bot.
//
// Pure module: only uses `fetch` and string ops (NO Workers/Node-specific imports),
// so it can be imported by BOTH the webhook route (Cloudflare Workers) and a
// Convex action (Convex runtime) without bundling issues.

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const VISION_MODEL = "google/gemini-2.0-flash-001";

export interface TelegramProductExtraction {
  name: string; // caption language; Arabic ⇒ Algerian Darija; short
  description: string; // caption language; 1–2 short sentences
  price: number | null; // bare integer; null if not found (NEVER guessed)
  quantity: number | null; // integer; null if not found
  language: "ar" | "fr" | "en";
}

// ============ DIGIT NORMALIZATION ============

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩"; // U+0660–0669
const EXT_ARABIC_INDIC = "۰۱۲۳۴۵۶۷۸۹"; // U+06F0–06F9 (Persian/Urdu)

/** Convert Arabic-Indic / Eastern Arabic-Indic digits to Western 0-9. */
export function normalizeDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (ch) => {
    const ai = ARABIC_INDIC.indexOf(ch);
    if (ai !== -1) return String(ai);
    const ei = EXT_ARABIC_INDIC.indexOf(ch);
    if (ei !== -1) return String(ei);
    return ch;
  });
}

// ============ PRICE / QUANTITY PARSING (fast-path, runs before the AI) ============

export interface ParsedPriceQuantity {
  price: number | null;
  quantity: number | null;
}

// A run of digits with optional . or , thousand separators (NOT spaces, so that
// "2500 10" is treated as two separate numbers).
const NUM = "(\\d[\\d.,]*\\d|\\d)";

function toInt(numStr: string): number | null {
  const clean = numStr.replace(/[.,\s]/g, "");
  if (!clean) return null;
  const n = parseInt(clean, 10);
  return isNaN(n) ? null : n;
}

/**
 * Extract a price and quantity from a freeform caption such as:
 *   "2500 10"               → price 2500, qty 10  (positional: price first)
 *   "السعر 2500 الكمية 10"  → labeled
 *   "2500 دج، 10 قطع"        → currency + quantity-word marked
 *   "casque 2500 qty 10"     → bare price + labeled qty
 *   "2500"                   → price only
 * Returns nulls for anything it can't confidently read (the AI fills the gaps).
 */
export function parsePriceQuantity(caption: string): ParsedPriceQuantity {
  const text = normalizeDigits(caption || "");
  if (!text.trim()) return { price: null, quantity: null };

  let price: number | null = null;
  let quantity: number | null = null;

  // 1. Labeled price: "السعر 2500" / "prix: 2500" / "price 2500" / "ثمن 2500"
  const priceLabel = text.match(
    new RegExp("(?:السعر|الثمن|ثمن|prix|price)\\s*:?\\s*" + NUM, "i")
  );
  if (priceLabel) price = toInt(priceLabel[1]);

  // 2. Labeled quantity: "الكمية 10" / "qty 10" / "quantité 10" / "عدد 10"
  const qtyLabel = text.match(
    new RegExp(
      "(?:الكمية|الكميه|كمية|العدد|عدد|quantit[ée]|qty|quantity)\\s*:?\\s*" + NUM,
      "i"
    )
  );
  if (qtyLabel) quantity = toInt(qtyLabel[1]);

  // 2b. "x10" / "×10" style quantity
  if (quantity === null) {
    const xMatch = text.match(new RegExp("[x×]\\s*" + NUM, "i"));
    if (xMatch) quantity = toInt(xMatch[1]);
  }

  // 3. Currency-marked number = price: "2500 دج" / "2500 da" / "دج 2500"
  if (price === null) {
    const after = text.match(
      new RegExp(NUM + "\\s*(?:دج|د\\.?ج|دينار|دنانير|da|dzd)", "i")
    );
    if (after) price = toInt(after[1]);
  }

  // 4. Quantity-word-marked number = quantity: "10 قطع" / "10 pièces"
  if (quantity === null) {
    const qw = text.match(
      new RegExp(
        NUM + "\\s*(?:قطعة|قطع|قطعه|حبة|حبات|حبه|وحدة|وحدات|pi[èe]ces?|pcs?|units?)",
        "i"
      )
    );
    if (qw) quantity = toInt(qw[1]);
  }

  // 5. Fallback to bare numbers when something is still missing.
  if (price === null || quantity === null) {
    const allNums = (text.match(new RegExp(NUM, "g")) || [])
      .map(toInt)
      .filter((n): n is number => n !== null && n > 0);

    if (price === null && quantity === null) {
      if (allNums.length === 1) {
        price = allNums[0];
      } else if (allNums.length >= 2) {
        // Positional convention: first number = price, second = quantity.
        price = allNums[0];
        quantity = allNums[1];
      }
    } else if (price === null) {
      const candidate = allNums.find((n) => n !== quantity);
      if (candidate !== undefined) price = candidate;
    } else if (quantity === null) {
      const others = allNums.filter((n) => n !== price);
      if (others.length) quantity = others[0];
    }
  }

  if (price !== null && price <= 0) price = null;
  if (quantity !== null && quantity <= 0) quantity = null;

  return { price, quantity };
}

// ============ AI VISION EXTRACTION ============

function extractJSON(text: string): string {
  let t = text.trim();
  // Strip markdown code fences if present.
  t = t.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    return t.slice(start, end + 1);
  }
  return t;
}

function buildPrompt(caption: string): string {
  const cap = caption && caption.trim() ? caption.trim() : "(no caption)";
  return `You are helping an Algerian e-commerce seller add a product to their online store from a photo they sent on Telegram.

The seller's caption (may be empty) is here, between markers:
<<<CAPTION
${cap}
CAPTION>>>

Produce a short storefront listing and return ONLY a JSON object:

1. name: a short product name (max ~6 words) for the item in the photo.
2. description: 1–2 short, natural sentences that sell the product. Lead with the benefit, friendly brother-to-brother tone, no corporate fluff.
3. price: the selling price as a plain integer (no currency symbol). Take it from the caption first; if it is not in the caption, read it from the image (a price tag or handwriting). If you truly cannot find a price, return null. NEVER invent a price.
4. quantity: the stock quantity as a plain integer. Take it from the caption first; otherwise from the image. If not found, return null. NEVER invent it.

LANGUAGE RULES (critical):
- Detect the language of the caption and write "name" and "description" in that SAME language.
- If the caption is Arabic OR there is no caption → write in ALGERIAN DARIJA (everyday spoken Algerian), NOT Moroccan and NOT Modern Standard Arabic (فصحى).
  Use Algerian words: تاع (not ديال), درك (not دابا), حبّيت (not بغيت), وين (not فين), واش (not شنو), دراهم (not فلوس), شاب/مليح (not زوين), خويا (not صاحبي). Keep French commerce words as-is when natural.
- If the caption is French → write in French. If English → write in English.

NUMBER RULES:
- Convert any Arabic-Indic digits (٠١٢٣…) to normal digits.
- Strip currency words (دج, دينار, DA, DZD) and quantity words (قطعة, قطع, حبة, pièces, qty) — return bare integers only.

Return ONLY this JSON, nothing else:
{"name": "...", "description": "...", "price": 2500, "quantity": 10, "language": "ar"}
("price" and "quantity" must be a number or null. "language" must be "ar", "fr", or "en".)`;
}

/**
 * Calls Gemini (via OpenRouter) on the product photo + caption.
 * Returns null on any network / parse failure or if no usable name was produced
 * (callers then fall back to legacy caption parsing).
 */
export async function extractProductFromPhoto(
  imageUrl: string,
  caption: string,
  apiKey: string
): Promise<TelegramProductExtraction | null> {
  if (!apiKey || !imageUrl) return null;

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": "https://sitedz.com",
        "X-Title": "SiteDZ Telegram Product AI",
      },
      body: JSON.stringify({
        model: VISION_MODEL,
        messages: [
          {
            role: "user",
            content: [
              { type: "image_url", image_url: { url: imageUrl } },
              { type: "text", text: buildPrompt(caption) },
            ],
          },
        ],
        max_tokens: 400,
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      console.error("Telegram AI vision error:", await response.text());
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(extractJSON(content));
    if (!parsed || typeof parsed.name !== "string" || !parsed.name.trim()) {
      return null;
    }

    const price =
      typeof parsed.price === "number" && isFinite(parsed.price) && parsed.price > 0
        ? Math.round(parsed.price)
        : null;
    const quantity =
      typeof parsed.quantity === "number" &&
      isFinite(parsed.quantity) &&
      parsed.quantity > 0
        ? Math.round(parsed.quantity)
        : null;
    const language: "ar" | "fr" | "en" =
      parsed.language === "fr" || parsed.language === "en" ? parsed.language : "ar";

    return {
      name: parsed.name.trim().slice(0, 80),
      description:
        typeof parsed.description === "string"
          ? parsed.description.trim().slice(0, 400)
          : "",
      price,
      quantity,
      language,
    };
  } catch (err) {
    console.error("Telegram AI extraction failed:", err);
    return null;
  }
}
