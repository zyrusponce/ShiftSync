export type GoogleAccount = { name: string; email: string };

const ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);
const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

type GoogleClaims = {
  iss?: unknown;
  aud?: unknown;
  exp?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
};

function decodeBase64Url(value: string): string {
  const cleaned = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/=+$/, "");
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of cleaned) {
    const index = BASE64_ALPHABET.indexOf(char);
    if (index === -1) throw new Error("Invalid base64");
    buffer = (buffer << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  let encoded = "";
  for (const byte of bytes) encoded += `%${byte.toString(16).padStart(2, "0")}`;
  return decodeURIComponent(encoded);
}

export function accountFromIdToken(
  idToken: string,
  allowedAudiences: (string | undefined)[],
  nowSeconds = Date.now() / 1000,
): GoogleAccount {
  const parts = idToken.split(".");
  if (parts.length !== 3 || !parts[1]) {
    throw new Error("Google returned an invalid sign-in token.");
  }
  let claims: GoogleClaims;
  try {
    claims = JSON.parse(decodeBase64Url(parts[1])) as GoogleClaims;
  } catch {
    throw new Error("Google returned an invalid sign-in token.");
  }
  if (!claims || typeof claims !== "object") {
    throw new Error("Google returned an invalid sign-in token.");
  }
  const audiences = allowedAudiences.filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  const tokenAudience = Array.isArray(claims.aud)
    ? claims.aud.filter((value): value is string => typeof value === "string")
    : typeof claims.aud === "string"
      ? [claims.aud]
      : [];
  if (
    !audiences.length ||
    !tokenAudience.some((audience) => audiences.includes(audience))
  ) {
    throw new Error("This Google sign-in token was not issued for ShiftSync.");
  }
  if (typeof claims.iss !== "string" || !ISSUERS.has(claims.iss)) {
    throw new Error("This Google sign-in token has an unexpected issuer.");
  }
  if (typeof claims.exp !== "number" || claims.exp <= nowSeconds) {
    throw new Error("Your Google sign-in expired. Please try again.");
  }
  if (
    typeof claims.email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(claims.email.trim())
  ) {
    throw new Error("Google did not share an email address for this account.");
  }
  if (claims.email_verified !== true && claims.email_verified !== "true") {
    throw new Error("Please verify your Google email address first.");
  }
  const email = claims.email.trim().toLowerCase();
  const name =
    typeof claims.name === "string" && claims.name.trim()
      ? claims.name.trim()
      : email.split("@")[0];
  return { name, email };
}
