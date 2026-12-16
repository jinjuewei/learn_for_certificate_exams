import type { AccessIdentity, Env } from "./types.ts";

function b64UrlToBytes(s: string): Uint8Array {
  const padded = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

function asciiBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i);
  return out;
}

function normalizeTeamDomain(raw: string): string {
  const trimmed = raw.trim().replace(/\/$/, "");
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Verify Cloudflare Access JWT (Cf-Access-Jwt-Assertion or CF_Authorization cookie).
 * Uses the team's JWKS at /cdn-cgi/access/certs.
 */
export async function verifyAccessJwt(
  request: Request,
  env: Env,
): Promise<AccessIdentity> {
  if (env.DEV_AUTH_BYPASS === "1" && env.DEV_USER_EMAIL) {
    // Local-only bypass. Production must never set DEV_AUTH_BYPASS.
    return { email: env.DEV_USER_EMAIL.toLowerCase() };
  }

  const team = env.ACCESS_TEAM_DOMAIN;
  const aud = env.ACCESS_AUD;
  if (!team || !aud) {
    throw new Error("ACCESS_TEAM_DOMAIN and ACCESS_AUD must be configured");
  }

  const domain = normalizeTeamDomain(team);
  const issuer = new URL(domain).origin;

  let jwt = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!jwt) {
    const cookie = request.headers.get("Cookie") || "";
    const match = cookie.match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
    if (match) jwt = decodeURIComponent(match[1]);
  }
  if (!jwt) {
    throw new Error("Missing Access JWT");
  }

  const parts = jwt.split(".");
  if (parts.length !== 3) throw new Error("Malformed JWT");
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(new TextDecoder().decode(b64UrlToBytes(headerB64)));
  if (header.alg !== "RS256") throw new Error("Unsupported JWT alg");

  const certsRes = await fetch(`${issuer}/cdn-cgi/access/certs`);
  if (!certsRes.ok) throw new Error("Could not fetch Access certs");
  const certs = (await certsRes.json()) as {
    keys?: Array<JsonWebKey & { kid?: string; alg?: string; kty?: string }>;
  };
  const jwk = (certs.keys || []).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("No matching Access signing key");

  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );

  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    b64UrlToBytes(signatureB64),
    asciiBytes(`${headerB64}.${payloadB64}`),
  );
  if (!ok) throw new Error("Invalid JWT signature");

  const payload = JSON.parse(
    new TextDecoder().decode(b64UrlToBytes(payloadB64)),
  ) as {
    iss?: string;
    aud?: string | string[];
    exp?: number;
    nbf?: number;
    email?: string;
    sub?: string;
  };

  if (payload.iss && payload.iss !== issuer) {
    throw new Error("JWT issuer mismatch");
  }
  const audList = Array.isArray(payload.aud)
    ? payload.aud
    : payload.aud
      ? [payload.aud]
      : [];
  if (!audList.includes(aud)) throw new Error("JWT audience mismatch");

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp != null && now >= payload.exp) throw new Error("JWT expired");
  if (payload.nbf != null && now < payload.nbf) throw new Error("JWT not yet valid");
  if (!payload.email) throw new Error("JWT missing email claim");

  return { email: String(payload.email).toLowerCase(), sub: payload.sub };
}

export function isDevBypass(env: Env): boolean {
  return env.DEV_AUTH_BYPASS === "1" && Boolean(env.DEV_USER_EMAIL);
}
