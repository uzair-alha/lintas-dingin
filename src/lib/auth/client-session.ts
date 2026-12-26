import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const CLIENT_TRACKING_COOKIE_NAME = "ld_client_tracking";
const CLIENT_SESSION_TTL_SECONDS = 12 * 60 * 60;
const MAX_STORED_CODES = 10;

interface ClientTrackingPayload {
  role: "client";
  codes: string[];
  iat: number;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (secret.length < 32) {
    throw new Error(
      "Konfigurasi ADMIN_SESSION_SECRET tidak valid atau kurang dari 32 karakter.",
    );
  }
  return secret;
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac("sha256", `${secret}:client-tracking`)
    .update(encodedPayload, "utf8")
    .digest("base64url");
}

function createClientToken(codes: string[]): string {
  const secret = getSessionSecret();
  const iat = Math.floor(Date.now() / 1000);
  const uniqueCodes = Array.from(new Set(codes)).slice(-MAX_STORED_CODES);
  const payload: ClientTrackingPayload = {
    role: "client",
    codes: uniqueCodes,
    iat,
    exp: iat + CLIENT_SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

export function verifyClientToken(
  token: string | undefined | null,
): ClientTrackingPayload | null {
  const secret = getSessionSecret();
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = signPayload(encodedPayload, secret);
  const actualBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (actualBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as unknown;
    if (typeof decoded !== "object" || decoded === null) {
      return null;
    }
    const candidate = decoded as Partial<ClientTrackingPayload>;
    if (
      candidate.role !== "client" ||
      !Array.isArray(candidate.codes) ||
      typeof candidate.iat !== "number" ||
      typeof candidate.exp !== "number"
    ) {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (candidate.exp <= now) {
      return null;
    }
    const cleanCodes = candidate.codes.filter(
      (c): c is string => typeof c === "string" && c.length > 0,
    );
    return {
      role: "client",
      codes: cleanCodes,
      iat: candidate.iat,
      exp: candidate.exp,
    };
  } catch {
    return null;
  }
}

function getCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function getAuthorizedTrackingCodes(): Promise<string[]> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CLIENT_TRACKING_COOKIE_NAME)?.value;
  const payload = verifyClientToken(token);
  return payload?.codes ?? [];
}

export async function isClientAuthorizedForTrackingCode(
  normalizedCode: string,
): Promise<boolean> {
  const codes = await getAuthorizedTrackingCodes();
  return codes.includes(normalizedCode);
}

export async function attachClientTrackingCookie(
  response: NextResponse,
  normalizedCode: string,
): Promise<void> {
  const existing = await getAuthorizedTrackingCodes();
  const nextCodes = [...existing, normalizedCode];
  const token = createClientToken(nextCodes);
  response.cookies.set(
    CLIENT_TRACKING_COOKIE_NAME,
    token,
    getCookieOptions(CLIENT_SESSION_TTL_SECONDS),
  );
}

export function clearClientTrackingCookie(response: NextResponse): void {
  response.cookies.set(CLIENT_TRACKING_COOKIE_NAME, "", getCookieOptions(0));
}
