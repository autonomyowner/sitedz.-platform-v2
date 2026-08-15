// Generates references like MA5-20260520-A1B2C3
// 6-char random suffix in uppercase base36 (alphanumeric)
export function generateReference(now: Date = new Date()): string {
  const yyyy = now.getFullYear().toString();
  const mm = (now.getMonth() + 1).toString().padStart(2, "0");
  const dd = now.getDate().toString().padStart(2, "0");

  const randomBytes = new Uint8Array(4);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < 4; i++) randomBytes[i] = Math.floor(Math.random() * 256);
  }

  // Convert to base36 and take 6 chars, uppercase
  const hex = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const suffix = parseInt(hex, 16).toString(36).toUpperCase().padStart(6, "0").slice(0, 6);

  return `MA5-${yyyy}${mm}${dd}-${suffix}`;
}
